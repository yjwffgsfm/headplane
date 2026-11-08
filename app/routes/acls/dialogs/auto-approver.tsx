import { useState } from "react";

import Input from "~/components/input";
import Select from "~/components/select";
import TokenList from "~/components/token-list";
import { isValidRoute } from "~/utils/acl-policy";

import EditorDialog from "./editor-dialog";

// `null` stands for exit nodes, anything else is a route prefix.
export type ApproverTarget = string | null;

interface AutoApproverDialogProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  // Absent when creating a new entry.
  target?: ApproverTarget;
  approvers?: string[];
  existingRoutes: string[];
  exitNodeApprovers: string[];
  suggestions: string[];
  onSave: (target: ApproverTarget, approvers: string[]) => void;
}

export default function AutoApproverDialog({
  isOpen,
  setIsOpen,
  target,
  approvers,
  existingRoutes,
  exitNodeApprovers,
  suggestions,
  onSave,
}: AutoApproverDialogProps) {
  const isNew = target === undefined;
  const [isExitNode, setIsExitNode] = useState(target === null);
  const [route, setRoute] = useState(target ?? "");
  const [draft, setDraft] = useState<string[]>(() => [...(approvers ?? [])]);

  const trimmedRoute = route.trim();
  const isDuplicate = trimmedRoute !== target && existingRoutes.includes(trimmedRoute);
  const routeIsInvalid = !isValidRoute(trimmedRoute) || isDuplicate;
  const isInvalid = draft.length === 0 || (!isExitNode && routeIsInvalid);

  return (
    <EditorDialog
      description="由这些用户、组或标签通告的路由和出口节点无需人工审核即可获批。"
      isDisabled={isInvalid}
      isOpen={isOpen}
      onSubmit={() => onSave(isExitNode ? null : trimmedRoute, draft)}
      setIsOpen={setIsOpen}
      submitLabel={isNew ? "添加批准者" : "更新批准者"}
      title={isNew ? "新建自动批准器" : "编辑自动批准器"}
    >
      {isNew ? (
        <Select
          items={[
            { value: "route", label: "子网路由" },
            { value: "exit", label: "出口节点" },
          ]}
          label="批准对象"
          onValueChange={(value) => {
            const exit = value === "exit";
            setIsExitNode(exit);
            // There is only one exit node list, so start from what is there.
            if (exit) setDraft([...exitNodeApprovers]);
          }}
          value={isExitNode ? "exit" : "route"}
        />
      ) : null}
      {isExitNode ? null : (
        <Input
          errorMessage={
            isDuplicate
              ? "该路由已有批准者。"
              : "请输入 IPv4 或 IPv6 前缀，例如 10.0.0.0/8。"
          }
          invalid={trimmedRoute.length > 0 && routeIsInvalid}
          label="路由"
          onChange={setRoute}
          placeholder="10.0.0.0/8"
          value={route}
        />
      )}
      <TokenList
        description="设备会被自动批准的用户、组或标签。"
        emptyText="尚未添加批准者"
        label="批准者"
        onChange={setDraft}
        placeholder="tag:router"
        suggestions={suggestions}
        values={draft}
      />
    </EditorDialog>
  );
}
