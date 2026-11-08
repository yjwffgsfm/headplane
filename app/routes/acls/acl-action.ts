import * as v from "valibot";

import { authContext, headscaleContext, requestApiContext } from "~/server/context";
import { isDataWithApiError } from "~/server/headscale/api/error-client";
import { ActionError, createAction } from "~/server/web/actions";
import { Capabilities } from "~/server/web/roles";
import { parsePolicy } from "~/utils/acl-policy";
import { invalid, ok } from "~/utils/form";

// Headscale prefixes policy parse errors with one of these, for HuJSON syntax
// and for the policy structure respectively.
const parseErrorPrefixes = ["parsing HuJSON:", "parsing policy from bytes:"];

export const aclAction = createAction({
  capability: Capabilities.write_policy,
  async setup({ request, context }) {
    const principal = await context.get(authContext).require(request);
    const { api } = await context.get(requestApiContext)(request);
    const { capabilities } = context.get(headscaleContext);
    return { principal, api, capabilities };
  },
  intents: {
    save: {
      fields: {
        policy: v.pipe(
          v.string(),
          v.check((value) => value.trim().length > 0, "策略不能为空。"),
        ),
      },
      async handler(input, { api, capabilities }) {
        const parsed = parsePolicy(input.policy);
        if (!parsed.ok) {
          return invalid({ form: `语法错误：${parsed.error}` });
        }

        // Older Headscale only says `unknown field "grants"`.
        const hasGrants = parsed.policy.keyOrder.includes("grants");
        if (hasGrants && !capabilities.policySupportsGrants) {
          throw new ActionError(
            "Grant 需要 Headscale 0.29 或更高版本。请移除 `grants` 部分或升级 Headscale。",
          );
        }

        try {
          await api.policy.set(input.policy);
        } catch (error) {
          if (!isDataWithApiError(error)) {
            throw error;
          }

          if (error.data.rawData.includes("update is disabled")) {
            throw new ActionError(
              "ACL 策略为只读。请在 Headscale 配置中将 `policy.mode` 设置为 `database` 以进行编辑。",
              403,
            );
          }

          const message = error.data.data?.message;
          const prefix = parseErrorPrefixes.find(
            (prefix) => typeof message === "string" && message.includes(prefix),
          );
          if (typeof message === "string" && prefix) {
            const detail = message.slice(message.indexOf(prefix) + prefix.length).trim();
            return invalid({ form: `语法错误：${detail}` });
          }

          throw error;
        }

        return ok("策略已更新");
      },
    },
  },
});
