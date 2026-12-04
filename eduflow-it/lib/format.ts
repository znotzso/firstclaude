import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";

/** All dates are shown in Vietnam time, whatever the server's timezone. */
export const TIME_ZONE = "Asia/Ho_Chi_Minh";

function parts(iso: string) {
  const f = new Intl.DateTimeFormat("vi-VN", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "long",
    hour12: false,
  });
  const out: Record<string, string> = {};
  for (const p of f.formatToParts(new Date(iso))) out[p.type] = p.value;
  return out;
}

/** 04/12/2026 */
export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "–";
  const p = parts(iso);
  return `${p.day}/${p.month}/${p.year}`;
}

/** 04/12/2026 09:00 */
export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return "–";
  const p = parts(iso);
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
}

/** Thứ Năm, 04/12/2026 */
export function fmtWeekday(iso: string): string {
  const p = parts(iso);
  const wd = p.weekday.charAt(0).toUpperCase() + p.weekday.slice(1);
  return `${wd}, ${p.day}/${p.month}/${p.year}`;
}

/** 09:00 */
export function fmtTime(iso: string): string {
  const p = parts(iso);
  return `${p.hour}:${p.minute}`;
}

/** "khoảng 3 giờ trước" */
export function fmtRelative(iso: string): string {
  return formatDistanceToNow(new Date(iso), { addSuffix: true, locale: vi });
}

/** Value for <input type="datetime-local"> in Vietnam time. */
export function toLocalInput(iso: string): string {
  const p = parts(iso);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Parse a datetime-local value typed in Vietnam time (UTC+7) to ISO. */
export function fromLocalInput(value: string): string {
  return new Date(`${value}:00+07:00`).toISOString();
}

export function fmtNumber(n: number): string {
  return new Intl.NumberFormat("vi-VN").format(n);
}

export function fmtPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

export function fmtBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** "06 giờ" as in the design's curriculum list. */
export function fmtHours(h: number): string {
  return `${String(h).padStart(2, "0")} giờ`;
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const last = words.at(-1) ?? "";
  const first = words.length > 1 ? words[0] : "";
  return ((first[0] ?? "") + (last[0] ?? "")).toUpperCase() || "?";
}

export function quarterOf(iso: string): { year: number; quarter: number } {
  const p = parts(iso);
  return {
    year: Number(p.year),
    quarter: Math.floor((Number(p.month) - 1) / 3) + 1,
  };
}

export function quarterLabel(iso = new Date().toISOString()): string {
  const { year, quarter } = quarterOf(iso);
  return `Quý ${["I", "II", "III", "IV"][quarter - 1]}/${year}`;
}
