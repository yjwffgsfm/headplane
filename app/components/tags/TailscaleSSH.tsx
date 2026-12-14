import Chip from "../chip";
import Tooltip from "../tooltip";

export function TailscaleSSHTag() {
  return (
    <Tooltip content="这台设备已宣告 Tailscale SSH，因此可以使用 Tailscale 账号并通过 Headplane Web 界面完成 SSH 认证。">
      <Chip text="SSH" />
    </Tooltip>
  );
}
