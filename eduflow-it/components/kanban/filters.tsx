"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/icon";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

const SEGMENTS = [
  { value: "", label: "Tất cả" },
  { value: "individual", label: "Cá nhân" },
  { value: "enterprise", label: "Doanh nghiệp" },
];

function useParamHref() {
  const pathname = usePathname();
  const params = useSearchParams();
  return (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    return `${pathname}${next.size ? `?${next}` : ""}`;
  };
}

/** Segmented control from the board header: Tất cả · Cá nhân · Doanh nghiệp. */
export function SegmentSwitch() {
  const params = useSearchParams();
  const href = useParamHref();
  const current = params.get("segment") ?? "";
  return (
    <div className="inline-flex items-center rounded-full bg-surface-container-lowest p-1 shadow-sm" role="tablist" aria-label="Phân khúc">
      {SEGMENTS.map((s) => (
        <Link
          key={s.value}
          href={href("segment", s.value || null)}
          role="tab"
          aria-selected={current === s.value}
          scroll={false}
          className={cn(
            "rounded-full px-gutter-md py-1 text-label-md transition-colors duration-state-change",
            current === s.value
              ? "bg-secondary-container text-on-secondary-container"
              : "text-on-surface-variant hover:text-on-surface",
          )}
        >
          {s.label}
        </Link>
      ))}
    </div>
  );
}

export function FilterMenu({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const href = useParamHref();
  const category = params.get("category") ?? "";
  const mine = params.get("mine") === "1";
  const closed = params.get("closed") === "1";
  const active = Boolean(category || mine || closed);
  const go = (key: string, value: string | null) => router.push(href(key, value), { scroll: false });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Bộ lọc"
          className={cn(
            "relative flex size-10 items-center justify-center rounded-full bg-surface-container-lowest text-on-surface-variant shadow-sm hover:text-on-surface",
            active && "text-primary",
          )}
        >
          <Icon name="tune" className="text-[22px]" />
          {active && <span className="absolute top-2 right-2 size-2 rounded-full bg-primary" />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>Lĩnh vực</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={category} onValueChange={(v) => go("category", v || null)}>
          <DropdownMenuRadioItem value="">Tất cả lĩnh vực</DropdownMenuRadioItem>
          {categories.map((c) => (
            <DropdownMenuRadioItem key={c.id} value={c.id}>
              {c.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem checked={mine} onCheckedChange={(v) => go("mine", v ? "1" : null)}>
          Chỉ ý tưởng của tôi
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem checked={closed} onCheckedChange={(v) => go("closed", v ? "1" : null)}>
          Hiện cả Từ chối / Lưu trữ
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
