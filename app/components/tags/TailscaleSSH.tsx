import Chip from "../chip";
import Tooltip from "../tooltip";

export function TailscaleSSHTag() {
  return (
    <Tooltip content="此设备通告了 Tailscale SSH，允许你使用 Tailscale 账号并通过 Headplane Web 界面认证 SSH 凭据。">
      <Chip text="SSH" />
    </Tooltip>
  );
}
