import Chip from "../chip";
import Tooltip from "../tooltip";

export function TailscaleSSHTag() {
  return (
    <Tooltip content="该设备通告了 Tailscale SSH，你可以用 Tailscale 账号认证 SSH 凭据，也可以通过 Headplane 的 Web 界面连接。">
      <Chip text="SSH" />
    </Tooltip>
  );
}
