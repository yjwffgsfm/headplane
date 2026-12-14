import { useState } from "react";

import Link from "~/components/link";
import TokenList from "~/components/token-list";
import { isValidTagName, type Grant } from "~/utils/acl-policy";

import EditorDialog from "./editor-dialog";

interface GrantDialogProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  grant?: Grant;
  sources: string[];
  destinations: string[];
  onSave: (grant: Grant) => void;
}

const EMPTY: Grant = { src: [], dst: [], ip: ["*"], via: [], extra: {} };
const IP_SUGGESTIONS = ["*", "tcp:22", "tcp:80", "tcp:443", "udp:53", "icmp"];

export default function GrantDialog({
  isOpen,
  setIsOpen,
  grant,
  sources,
  destinations,
  onSave,
}: GrantDialogProps) {
  const [draft, setDraft] = useState<Grant>(() => structuredClone(grant ?? EMPTY));

  // A grant that only carries app capabilities has no `ip`.
  const isInvalid =
    draft.src.length === 0 ||
    draft.dst.length === 0 ||
    (draft.ip.length === 0 && !("app" in draft.extra));

  return (
    <EditorDialog
      description={
        <>
          Grant
          允许流量从一组来源发往一组目标。与访问规则不同，端口与协议和目标分开设置。应用能力会保留，但只能在文件中编辑。完整语法见{" "}
          <Link external styled to="https://tailscale.com/kb/1324/grants">
            Tailscale Grant 指南
          </Link>
          。
        </>
      }
      isDisabled={isInvalid}
      isOpen={isOpen}
      onSubmit={() => onSave(draft)}
      setIsOpen={setIsOpen}
      submitLabel={grant ? "更新 Grant" : "添加 Grant"}
      title={grant ? "编辑 Grant" : "新建 Grant"}
    >
      <TokenList
        description="允许发起连接的用户组、标签、主机、用户或自动组。"
        emptyText="还没有来源"
        label="来源"
        onChange={(src) => setDraft({ ...draft, src })}
        placeholder="group:eng"
        suggestions={sources}
        values={draft.src}
      />
      <TokenList
        description="流量允许去往的位置，不带端口。"
        emptyText="还没有目标"
        label="目标"
        onChange={(dst) => setDraft({ ...draft, dst })}
        placeholder="tag:web"
        suggestions={destinations}
        values={draft.dst}
      />
      <TokenList
        description="端口与协议，例如 tcp:443，或 * 表示全部。"
        emptyText="还没有端口"
        label="端口与协议"
        onChange={(ip) => setDraft({ ...draft, ip })}
        placeholder="tcp:443"
        suggestions={IP_SUGGESTIONS}
        values={draft.ip}
      />
      <TokenList
        description="可选。流量必须经由的子网路由器或出口节点标签。出口节点请用 autogroup:internet 作为目标。只允许标签。"
        emptyText="流量不经过特定节点"
        label="经由"
        onChange={(via) => setDraft({ ...draft, via })}
        placeholder="tag:router"
        suggestions={sources.filter((source) => source.startsWith("tag:"))}
        validate={isValidTagName}
        values={draft.via}
      />
    </EditorDialog>
  );
}
