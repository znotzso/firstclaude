"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

// Categorical pair validated with the dataviz validator (light surface): PASS.
const SERIES = [
  { key: "submitted", label: "Đề xuất mới", color: "#5E2CE0" },
  { key: "approved", label: "Được phê duyệt", color: "#EA580C" },
] as const;

type Row = { month: string; submitted: number; approved: number };

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { dataKey?: string | number; value?: number }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-base bg-surface-container-lowest px-3 py-2 text-body-sm shadow-md ring-1 ring-surface-container-high">
      <p className="mb-1 text-label-md">{label}</p>
      {SERIES.map((s) => {
        const v = payload.find((p) => p.dataKey === s.key)?.value ?? 0;
        return (
          <p key={s.key} className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
            <span className="text-on-surface-variant">{s.label}</span>
            <span className="ml-auto pl-3 font-semibold tabular-nums">{v}</span>
          </p>
        );
      })}
    </div>
  );
}

/** Ideas submitted vs approved per month (grouped bars, one axis). */
export function TrendChart({ data }: { data: Row[] }) {
  return (
    <figure className="flex flex-col gap-gutter-sm">
      <ul className="flex flex-wrap gap-gutter-md text-body-sm" aria-label="Chú giải">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <span className="size-3 rounded-sm" style={{ background: s.color }} />
            {s.label}
          </li>
        ))}
      </ul>
      <div className="h-56" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={2} barCategoryGap="28%" margin={{ top: 8, right: 4, bottom: 0, left: -24 }}>
            <CartesianGrid vertical={false} stroke="#E8E6F4" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: "#494455", fontSize: 12 }} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "#494455", fontSize: 12 }} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "#F0EFF8" }} />
            {SERIES.map((s) => (
              <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={22} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Số ý tưởng đề xuất mới và được phê duyệt theo tháng</caption>
        <thead>
          <tr>
            <th>Tháng</th>
            {SERIES.map((s) => (
              <th key={s.key}>{s.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((r) => (
            <tr key={r.month}>
              <td>{r.month}</td>
              <td>{r.submitted}</td>
              <td>{r.approved}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
