import Chip from "../chip";
import Tooltip from "../tooltip";

export interface SubnetTagProps {
  isEnabled?: boolean;
  count: number;
}

export function SubnetTag({ isEnabled, count }: SubnetTagProps) {
  return (
    <Tooltip
      content={
        isEnabled ? (
          <>这台设备已宣告子网路由。</>
        ) : (
          <>这台设备有等待批准的子网路由。在设备菜单的「编辑路由设置」中审核。</>
        )
      }
    >
      <Chip text={`${count} 条子网路由`} variant={isEnabled ? "neutral" : "warn"} />
    </Tooltip>
  );
}
