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
          Grant 允许来自一组来源的流量前往一组目标。与访问规则不同，端口和协议与目标分开设置。应用能力（app）会保留，但只能在文件中编辑。请参阅{" "}
          <Link external styled to="https://tailscale.com/kb/1324/grants">
            Tailscale Grant 指南
          </Link>{" "}
          了解完整语法。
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
        description="允许发起连接的组、标签、主机、用户或自动组。"
        emptyText="暂无来源"
        label="来源"
        onChange={(src) => setDraft({ ...draft, src })}
        placeholder="group:eng"
        suggestions={sources}
        values={draft.src}
      />
      <TokenList
        description="流量允许前往的位置，不含端口。"
        emptyText="暂无目标"
        label="目标"
        onChange={(dst) => setDraft({ ...draft, dst })}
        placeholder="tag:web"
        suggestions={destinations}
        values={draft.dst}
      />
      <TokenList
        description="端口与协议，例如 tcp:443，或用 * 表示全部。"
        emptyText="暂无端口"
        label="端口与协议"
        onChange={(ip) => setDraft({ ...draft, ip })}
        placeholder="tcp:443"
        suggestions={IP_SUGGESTIONS}
        values={draft.ip}
      />
      <TokenList
        description="可选。流量必须经过的子网路由器或出口节点的标签。出口节点请使用 autogroup:internet 作为目标。仅允许标签。"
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
