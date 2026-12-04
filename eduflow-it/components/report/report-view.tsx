import Link from "next/link";
import { Panel, ProgressBar, StatusTag, Tag } from "@/components/ds";
import { fmtNumber, fmtPercent } from "@/lib/format";
import type { ReportData } from "@/lib/reports";
import { TrendChart } from "./trend-chart";

function Kpi({
  label,
  value,
  badge,
  badgeColor,
  accent,
}: {
  label: string;
  value: string;
  badge?: string;
  badgeColor: "emerald" | "violet" | "blue" | "amber" | "neutral";
  accent?: boolean;
}) {
  return (
    <div className="flex flex-col gap-gutter-xs rounded-xl bg-surface-container-lowest p-gutter-lg shadow-sm print:shadow-none print:ring-1 print:ring-surface-container-high">
      <span className="text-label-md text-on-surface-variant">{label}</span>
      <div className="flex items-baseline justify-between gap-2">
        <span className={`font-display text-display-lg tabular-nums ${accent ? "text-primary" : ""}`}>{value}</span>
        {badge && (
          <Tag color={badgeColor} size="sm" className="tabular-nums">
            {badge}
          </Tag>
        )}
      </div>
    </div>
  );
}

/** Report body shared by /reports and its printable version. */
export function ReportView({ data, interactive = true }: { data: ReportData; interactive?: boolean }) {
  const speed =
    data.avgApprovalDays !== null && data.avgApprovalDaysPrev !== null
      ? data.avgApprovalDaysPrev - data.avgApprovalDays
      : null;
  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4">
        <Kpi
          label="Tổng ý tưởng đang quản lý"
          value={fmtNumber(data.managed)}
          badge={data.managedDelta !== null ? `${data.managedDelta >= 0 ? "+" : ""}${Math.round(data.managedDelta * 100)}%` : undefined}
          badgeColor={data.managedDelta !== null && data.managedDelta < 0 ? "neutral" : "emerald"}
        />
        <Kpi
          label="Tỷ lệ duyệt gói Doanh nghiệp"
          value={data.b2bApprovalRate !== null ? fmtPercent(data.b2bApprovalRate) : "–"}
          badge={`B2B · ${data.b2bDecided} hồ sơ`}
          badgeColor="violet"
          accent
        />
        <Kpi
          label="Thời gian duyệt trung bình"
          value={data.avgApprovalDays !== null ? `${data.avgApprovalDays.toFixed(1)}d` : "–"}
          badge={
            speed !== null
              ? speed >= 0
                ? `Nhanh hơn ${speed.toFixed(1)}d`
                : `Chậm hơn ${Math.abs(speed).toFixed(1)}d`
              : undefined
          }
          badgeColor="blue"
        />
        <Kpi
          label="Học viên dự kiến tiếp cận"
          value={fmtNumber(data.learners)}
          badge={data.quarter}
          badgeColor="amber"
        />
      </section>

      <section className="grid grid-cols-1 items-start gap-gutter-lg xl:grid-cols-12 print:grid-cols-2">
        <Panel className="xl:col-span-5 print:shadow-none">
          <h2 className="font-headline text-headline-md">Phân bổ theo lĩnh vực CNTT</h2>
          <ul className="flex flex-col gap-gutter-md">
            {data.byCategory.map(({ category, count, share }) => (
              <li key={category.id} className="flex flex-col gap-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-title-sm">{category.name}</span>
                  <span className="text-label-md text-on-surface-variant tabular-nums">
                    {count} ý tưởng ({fmtPercent(share)})
                  </span>
                </div>
                <ProgressBar value={share * 100} className="h-2.5" label={category.name} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="xl:col-span-7 print:shadow-none">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md">Hàng đợi duyệt Doanh nghiệp (B2B)</h2>
            {interactive && (
              <Link href="/reviews" className="text-label-md text-primary hover:underline">
                Xem việc cần duyệt
              </Link>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-surface-container-high text-on-surface-variant">
                  <th className="py-gutter-sm pr-gutter-md text-label-md">Chương trình</th>
                  <th className="px-gutter-md py-gutter-sm text-label-md">Đối tác</th>
                  <th className="px-gutter-md py-gutter-sm text-label-md">Trạng thái</th>
                  <th className="py-gutter-sm pl-gutter-md text-right text-label-md">Học viên</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container">
                {data.b2bQueue.map(({ idea, partner }) => (
                  <tr key={idea.id}>
                    <td className="py-gutter-md pr-gutter-md text-title-sm">
                      {interactive ? (
                        <Link href={`/ideas/${idea.code}`} className="hover:text-primary hover:underline">
                          {idea.title}
                        </Link>
                      ) : (
                        idea.title
                      )}
                    </td>
                    <td className="px-gutter-md py-gutter-md text-body-md text-on-surface-variant">{partner}</td>
                    <td className="px-gutter-md py-gutter-md">
                      <StatusTag status={idea.status} size="sm" />
                    </td>
                    <td className="py-gutter-md pl-gutter-md text-right font-mono text-mono-sm tabular-nums">
                      {idea.targetLearners}
                    </td>
                  </tr>
                ))}
                {data.b2bQueue.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-gutter-lg text-center text-body-md text-on-surface-variant">
                      Chưa có hồ sơ Doanh nghiệp nào đang xử lý.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      </section>

      <section className="grid grid-cols-1 items-start gap-gutter-lg xl:grid-cols-12 print:grid-cols-2">
        <Panel className="xl:col-span-5 print:shadow-none">
          <div>
            <h2 className="font-headline text-headline-md">Phễu chuyển đổi</h2>
            <p className="text-body-sm text-on-surface-variant">Số ý tưởng đã từng đạt tới mỗi bước, so với số đề xuất.</p>
          </div>
          <ol className="flex flex-col gap-gutter-sm">
            {data.funnel.map((f) => (
              <li key={f.key} className="grid grid-cols-[88px_1fr_72px] items-center gap-gutter-sm">
                <span className="text-title-sm">{f.label}</span>
                <ProgressBar value={f.rate * 100} className="h-2.5" label={f.label} />
                <span className="text-right text-label-md tabular-nums">
                  {f.count} · {fmtPercent(f.rate)}
                </span>
              </li>
            ))}
          </ol>
        </Panel>
        <Panel className="xl:col-span-7 print:shadow-none">
          <div>
            <h2 className="font-headline text-headline-md">Xu hướng 6 tháng</h2>
            <p className="text-body-sm text-on-surface-variant">Đề xuất mới và số ý tưởng được phê duyệt mỗi tháng.</p>
          </div>
          <TrendChart data={data.trend} />
        </Panel>
      </section>
    </div>
  );
}
