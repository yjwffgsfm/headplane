import { X } from "lucide-react";
import type { JSX } from "react";

import Button from "~/components/button";
import FilterDropdown from "~/components/filter-dropdown";
import type { User } from "~/types/User";
import type { PopulatedNode } from "~/utils/node-info";
import { getUserDisplayName, sortUsersByDisplayName } from "~/utils/user";

import { useMachineFilterParams } from "../hooks/use-machine-filter-params";

const STATUS_OPTIONS = [
  { value: "online", label: "在线" },
  { value: "offline", label: "离线" },
  { value: "expired", label: "已过期" },
] as const;

const ROUTE_OPTIONS = [
  { value: "exit-node", label: "出口节点" },
  { value: "subnet", label: "子网路由器" },
] as const;

interface MachineFiltersProps {
  users: User[];
  populatedNodes: PopulatedNode[];
}

export function MachineFilters({ users, populatedNodes }: MachineFiltersProps): JSX.Element {
  const {
    filterUser,
    filterTag,
    filterStatus,
    filterRoute,
    hasActiveFilters,
    setParam,
    clearFilters,
  } = useMachineFilterParams();

  const tagOwnedExists = populatedNodes.some((n) => !n.user);
  const userOptions = [
    ...(tagOwnedExists ? [{ value: "tag-owned", label: "标签所有" }] : []),
    ...sortUsersByDisplayName(users).map((u) => ({ value: u.name, label: getUserDisplayName(u) })),
  ];

  const untaggedExists = populatedNodes.some((n) => n.tags.length === 0);
  const tags = [...new Set(populatedNodes.flatMap((n) => n.tags))].filter(Boolean).sort();
  const tagOptions = tags.map((tag) => ({ value: tag, label: tag }));
  if (untaggedExists && tags.length > 0) {
    tagOptions.unshift({ value: "untagged", label: "（无标签）" });
  }

  return (
    <>
      {userOptions.length > 0 && (
        <FilterDropdown
          label="用户"
          onChange={(v) => setParam("user", v)}
          options={userOptions}
          value={filterUser}
        />
      )}
      {tagOptions.length > 0 && (
        <FilterDropdown
          label="标签"
          onChange={(v) => setParam("tag", v)}
          options={tagOptions}
          value={filterTag}
        />
      )}
      <FilterDropdown
        label="状态"
        onChange={(v) => setParam("status", v)}
        options={STATUS_OPTIONS}
        value={filterStatus}
      />
      <FilterDropdown
        label="路由"
        onChange={(v) => setParam("route", v)}
        options={ROUTE_OPTIONS}
        value={filterRoute}
      />
      {hasActiveFilters && (
        <Button onClick={clearFilters} variant="ghost">
          清除筛选
          <X className="size-3.5" />
        </Button>
      )}
    </>
  );
}
