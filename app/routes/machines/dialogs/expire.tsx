import ActionDialog from "~/components/action-dialog";
import type { Machine } from "~/types";

interface ExpireProps {
  machine: Machine;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export default function Expire({ machine, isOpen, setIsOpen }: ExpireProps) {
  return (
    <ActionDialog
      description="此设备将断开与 Tailnet 的连接，直到有人在该设备上再次登录。"
      fields={{ node_id: machine.id }}
      intent="expire"
      isDestructive
      onOpenChange={setIsOpen}
      open={isOpen}
      submitLabel="设为过期"
      title={`将 ${machine.givenName} 设为过期？`}
    />
  );
}
