import ActionDialog from "~/components/action-dialog";
import { KEY_EXPIRY_DAYS } from "~/server/headscale/api/resources/nodes";
import type { Machine } from "~/types";
import { isNoExpiry } from "~/utils/node-info";

interface KeyExpiryProps {
  machine: Machine;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export default function KeyExpiry({ machine, isOpen, setIsOpen }: KeyExpiryProps) {
  const isDisabling = !isNoExpiry(machine.expiry);

  return (
    <ActionDialog
      description={
        isDisabling
          ? "设备会一直保持登录，直到你将其设为过期或移除。"
          : `密钥将在 ${KEY_EXPIRY_DAYS} 天后过期，届时设备需要重新登录。`
      }
      fields={{ node_id: machine.id, disable_expiry: String(isDisabling) }}
      intent="toggle_expiry"
      onOpenChange={setIsOpen}
      open={isOpen}
      submitLabel={isDisabling ? "停用密钥过期" : "启用密钥过期"}
      title={`${isDisabling ? "停用" : "启用"} ${machine.givenName} 的密钥过期？`}
    />
  );
}
