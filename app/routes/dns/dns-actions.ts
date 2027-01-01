import * as v from "valibot";

import {
  authContext,
  headscaleConfigContext,
  headscaleContext,
  integrationContext,
} from "~/server/context";
import { isSameRecord } from "~/server/headscale/config-dns";
import { ActionError, createAction } from "~/server/web/actions";
import { Capabilities } from "~/server/web/roles";
import { invalid, ok, parseValues } from "~/utils/form";

import { moveItem } from "./reorder";
import { nameserver, recordValue } from "./schemas";

const text = (message: string) => v.pipe(v.string(), v.trim(), v.nonEmpty(message));
const toggle = v.picklist(["true", "false"]);

// Empty means the global nameservers rather than a split DNS domain.
const splitDomain = v.pipe(
  v.optional(v.string(), ""),
  v.trim(),
  v.transform((value) => value || undefined),
);

function nameserverPath(split?: string) {
  return split ? `dns.nameservers.split."${split}"` : "dns.nameservers.global";
}

function recordsWriteError(hasRecordsFile: boolean) {
  return new ActionError(
    hasRecordsFile
      ? "Headplane 无法写入 dns.extra_records_path 指定的 DNS 记录文件。"
      : "只能通过 dns.extra_records_path 更改 DNS 记录。",
    403,
  );
}

export const dnsAction = createAction({
  capability: Capabilities.write_network,
  async setup({ request, context }) {
    const principal = await context.get(authContext).require(request);
    const headscale = context.get(headscaleContext);
    const config = context.get(headscaleConfigContext);
    const integration = context.get(integrationContext);

    return {
      principal,
      config,
      dns: config.getDNSConfig(),
      patchConfig: async (patches: Parameters<typeof config.patch>[0]) => {
        if (!config.writable()) {
          throw new ActionError("Headscale 配置为只读。", 403);
        }
        await config.patch(patches);
        if (integration && !(await integration.onConfigChange(headscale))) {
          throw new ActionError(
            "已保存，但 Headscale 重启后未能恢复。请查看其日志。",
            502,
          );
        }
      },
    };
  },
  intents: {
    rename_tailnet: {
      fields: { name: text("请输入 Tailnet 名称。") },
      async handler(input, { patchConfig }) {
        await patchConfig([{ path: "dns.base_domain", value: input.name }]);
        return ok("Tailnet 已重命名");
      },
    },
    toggle_magic: {
      fields: { enabled: toggle },
      async handler(input, { patchConfig }) {
        const isEnabled = input.enabled === "true";
        await patchConfig([{ path: "dns.magic_dns", value: isEnabled }]);
        return ok(isEnabled ? "MagicDNS 已启用" : "MagicDNS 已禁用");
      },
    },
    override_dns: {
      fields: { enabled: toggle },
      async handler(input, { dns, patchConfig }) {
        const isEnabled = input.enabled === "true";
        // Headscale won't start overriding local DNS without a global nameserver.
        if (isEnabled && dns.nameservers.length === 0) {
          throw new ActionError("覆盖本地 DNS 前，请先添加全局名称服务器。");
        }

        await patchConfig([{ path: "dns.override_local_dns", value: isEnabled }]);
        return ok("DNS 覆盖设置已更新");
      },
    },
    add_ns: {
      fields: { nameserver, split_domain: splitDomain },
      async handler(input, { dns, patchConfig }) {
        const servers = input.split_domain
          ? (dns.splitDns[input.split_domain] ?? [])
          : dns.nameservers;
        if (servers.includes(input.nameserver)) {
          return invalid({ nameserver: "此名称服务器已在列表中。" });
        }

        await patchConfig([
          { path: nameserverPath(input.split_domain), value: [...servers, input.nameserver] },
        ]);
        return ok("名称服务器已添加");
      },
    },
    remove_ns: {
      fields: { nameserver: v.string(), split_domain: splitDomain },
      async handler(input, { dns, patchConfig }) {
        const current = input.split_domain
          ? (dns.splitDns[input.split_domain] ?? [])
          : dns.nameservers;
        if (!current.includes(input.nameserver)) {
          throw new ActionError("此名称服务器已不在列表中。");
        }

        const servers = current.filter((server) => server !== input.nameserver);

        if (!input.split_domain && servers.length === 0 && dns.overrideDns) {
          throw new ActionError(
            "覆盖本地 DNS 需要全局名称服务器。请先关闭覆盖。",
          );
        }

        // An empty split list is dropped so Headscale doesn't keep the domain.
        await patchConfig([
          {
            path: nameserverPath(input.split_domain),
            value: input.split_domain && servers.length === 0 ? null : servers,
          },
        ]);
        return ok("名称服务器已移除");
      },
    },
    move_ns: {
      fields: {
        nameserver: v.string(),
        split_domain: splitDomain,
        direction: v.picklist(["up", "down"]),
      },
      async handler(input, { dns, patchConfig }) {
        const servers = input.split_domain
          ? (dns.splitDns[input.split_domain] ?? [])
          : dns.nameservers;
        if (!servers.includes(input.nameserver)) {
          throw new ActionError("此名称服务器已不在列表中。");
        }

        // moveItem hands back the same list when there's nowhere to move.
        const moved = moveItem(servers, input.nameserver, input.direction);
        if (moved === servers) {
          throw new ActionError(
            `此名称服务器已经在${input.direction === "up" ? "顶部" : "底部"}。`,
          );
        }

        await patchConfig([{ path: nameserverPath(input.split_domain), value: moved }]);
        return ok();
      },
    },
    add_domain: {
      fields: { domain: text("请输入搜索域。") },
      async handler(input, { dns, patchConfig }) {
        if (dns.searchDomains.includes(input.domain)) {
          return invalid({ domain: "此搜索域已在列表中。" });
        }

        await patchConfig([
          { path: "dns.search_domains", value: [...dns.searchDomains, input.domain] },
        ]);
        return ok("搜索域已添加");
      },
    },
    remove_domain: {
      fields: { domain: v.string() },
      async handler(input, { dns, patchConfig }) {
        if (!dns.searchDomains.includes(input.domain)) {
          throw new ActionError("此搜索域已不在列表中。");
        }

        await patchConfig([
          {
            path: "dns.search_domains",
            value: dns.searchDomains.filter((domain) => domain !== input.domain),
          },
        ]);
        return ok("搜索域已移除");
      },
    },
    move_domain: {
      fields: { domain: v.string(), direction: v.picklist(["up", "down"]) },
      async handler(input, { dns, patchConfig }) {
        if (!dns.searchDomains.includes(input.domain)) {
          throw new ActionError("此搜索域已不在列表中。");
        }

        const moved = moveItem(dns.searchDomains, input.domain, input.direction);
        if (moved === dns.searchDomains) {
          throw new ActionError(
            `此搜索域已经在${input.direction === "up" ? "顶部" : "底部"}。`,
          );
        }

        await patchConfig([{ path: "dns.search_domains", value: moved }]);
        return ok();
      },
    },
    add_record: {
      fields: {
        type: v.picklist(["A", "AAAA"], "请选择记录类型。"),
        name: text("请输入域名。"),
        value: v.string(),
      },
      async handler(input, { config, dns }) {
        if (!config.recordsWritable()) {
          throw recordsWriteError(config.hasRecordsFile());
        }

        const value = parseValues(recordValue[input.type], input.value);
        if (!value.ok) {
          return invalid({ value: value.errors.form });
        }

        const record = { name: input.name, type: input.type, value: value.data };
        if (dns.extraRecords.some((r) => isSameRecord(r, record))) {
          return invalid({ value: "此域名已有指向该地址的记录。" });
        }

        await config.addDNS(record);
        return ok("记录已添加");
      },
    },
    remove_record: {
      fields: { type: v.string(), name: v.string(), value: v.string() },
      async handler(input, { config, dns }) {
        if (!config.recordsWritable()) {
          throw recordsWriteError(config.hasRecordsFile());
        }

        const record = { name: input.name, type: input.type, value: input.value };
        if (!dns.extraRecords.some((r) => isSameRecord(r, record))) {
          throw new ActionError("此记录已不在列表中。");
        }

        await config.removeDNS(record);
        return ok("记录已移除");
      },
    },
  },
});
