import ActionDialog from "~/components/action-dialog";
import Callout from "~/components/callout";
import Code from "~/components/code";
import Link from "~/components/link";
import Section, { RemoveButton, Row, RowList } from "~/components/section";

import AddRecord from "../dialogs/add-record";

interface Props {
  records: { name: string; type: "A" | string; value: string }[];
  hasRecordsFile: boolean;
  isDisabled: boolean;
  isReadOnly: boolean;
}

export default function ManageRecords({ records, hasRecordsFile, isDisabled, isReadOnly }: Props) {
  const isLocked = isDisabled || isReadOnly;

  const conflicts = new Set(
    records
      .filter((a) =>
        records.some((b) => a.name === b.name && a.type === b.type && a.value !== b.value),
      )
      .map((record) => `${record.name} (${record.type})`),
  );

  return (
    <Section
      action={isLocked ? undefined : <AddRecord />}
      description={
        <>
          为 Tailnet 中的每台设备将一个名称指向一个地址。Headscale 支持 A 和 AAAA 记录。{" "}
          <Link external styled to="https://headscale.net/stable/ref/dns">
            文档
          </Link>
          {!isDisabled && isReadOnly && hasRecordsFile && (
            <>
              {" "}
              要在此处编辑记录，请为 Headplane 授予对以下文件的写入权限：{" "}
              <Code>dns.extra_records_path</Code>.
            </>
          )}
          {!isDisabled && isReadOnly && !hasRecordsFile && (
            <>
              {" "}
              要在此处编辑记录，请将它们从 <Code>dns.extra_records</Code> 移到一个 JSON 文件，并将其设置为 <Code>dns.extra_records_path</Code>。
            </>
          )}
        </>
      }
      title="DNS 记录"
    >
      {conflicts.size > 0 && (
        <Callout className="mb-4" title="冲突记录" variant="warning">
          <p>这些名称对应多个地址，但设备只会解析其中一个。</p>
          <ul className="mt-1 font-mono text-xs">
            {[...conflicts].map((conflict) => (
              <li className="break-all" key={conflict}>
                {conflict}
              </li>
            ))}
          </ul>
        </Callout>
      )}
      {records.length === 0 ? (
        <p className="text-muted py-2.5 text-sm">没有 DNS 记录</p>
      ) : (
        <RowList>
          {records.map((record) => (
            <Row
              action={
                <ActionDialog
                  description={`设备将不再把此名称解析为 ${record.value}。`}
                  fields={{ name: record.name, type: record.type, value: record.value }}
                  intent="remove_record"
                  isDestructive
                  submitLabel="移除"
                  title={`移除 ${record.name} 的 ${record.type} 记录？`}
                  trigger={<RemoveButton disabled={isLocked} />}
                />
              }
              key={`${record.name}-${record.type}-${record.value}`}
            >
              <span className="grid grid-cols-1 gap-x-4 font-mono text-xs sm:grid-cols-2">
                <span className="break-all">{record.name}</span>
                <span className="break-all">
                  <span className="text-muted mr-2 inline-block w-8">{record.type}</span>
                  {record.value}
                </span>
              </span>
            </Row>
          ))}
        </RowList>
      )}
    </Section>
  );
}
