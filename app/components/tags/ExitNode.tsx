import Chip from "../chip";
import Tooltip from "../tooltip";

export interface ExitNodeTagProps {
  isEnabled?: boolean;
}

export function ExitNodeTag({ isEnabled }: ExitNodeTagProps) {
  return (
    <Tooltip
      content={
        isEnabled ? (
          <>这台设备正在充当出口节点。</>
        ) : (
          <>这台设备正在申请作为出口节点使用。在设备菜单的「编辑路由设置」中审核。</>
        )
      }
    >
      <Chip text="出口节点" variant={isEnabled ? "neutral" : "warn"} />
    </Tooltip>
  );
}
