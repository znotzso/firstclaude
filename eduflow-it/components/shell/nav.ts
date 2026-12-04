import type { Role } from "@/lib/types";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  roles?: Role[];
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/ideas", label: "Bảng ý tưởng", icon: "home" },
  { href: "/reviews", label: "Việc cần duyệt", icon: "fact_check" },
  { href: "/ideas/new", label: "Đề xuất ý tưởng mới", icon: "add_box" },
  { href: "/reports", label: "Tổng quan & Báo cáo", icon: "analytics" },
  // Phase 2: /meetings (Lịch họp hội đồng), /partners (Đối tác doanh nghiệp), /admin (Quản trị).
];

/** The nav item for a path: the longest matching prefix wins. */
export function activeHref(pathname: string): string | null {
  let best: string | null = null;
  for (const item of NAV_ITEMS) {
    const match =
      pathname === item.href || pathname.startsWith(`${item.href}/`);
    if (match && (!best || item.href.length > best.length)) best = item.href;
  }
  // /ideas/IDEA-204 belongs to the board, but /ideas/new has its own item.
  return best;
}
