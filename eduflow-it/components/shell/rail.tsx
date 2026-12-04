"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/app/actions/auth";
import { Icon } from "@/components/icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import { activeHref, NAV_ITEMS } from "./nav";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-10", className)} aria-hidden>
      <circle cx="13" cy="13" r="7" fill="#5E2CE0" />
      <circle cx="27" cy="13" r="7" fill="#EA580C" />
      <circle cx="20" cy="26" r="7" fill="#FFFFFF" />
    </svg>
  );
}

/** Left navigation rail: fixed indigo column from the design shell. */
export function Rail({ role }: { role: Role | null }) {
  const pathname = usePathname();
  const active = activeHref(pathname);
  const items = NAV_ITEMS.filter((i) => !i.roles || (role && i.roles.includes(role)));

  return (
    <aside className="sticky top-0 hidden h-dvh w-20 shrink-0 flex-col items-center justify-between bg-rail py-gutter-lg text-on-rail lg:flex">
      <div className="flex flex-col items-center gap-gutter-xl">
        <Link href="/ideas" aria-label="EduFlow IT">
          <BrandMark />
        </Link>
        <nav aria-label="Điều hướng chính" className="flex flex-col items-center gap-gutter-md">
          {items.map((item) => {
            const isActive = active === item.href;
            return (
              <Tooltip key={item.href}>
                <TooltipTrigger asChild>
                  <Link
                    href={item.href}
                    aria-label={item.label}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex size-11 items-center justify-center rounded-full transition-colors duration-state-change ease-state-change",
                      isActive
                        ? "bg-rail-active text-on-rail"
                        : "text-on-rail/75 hover:bg-rail-active/50 hover:text-on-rail",
                    )}
                  >
                    <Icon name={item.icon} filled={isActive} className="text-[22px]" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            );
          })}
        </nav>
      </div>
      <form action={signOutAction}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="submit"
              aria-label="Đăng xuất"
              className="flex size-11 items-center justify-center rounded-full text-on-rail/75 transition-colors duration-state-change hover:bg-rail-active/50 hover:text-on-rail"
            >
              <Icon name="logout" className="text-[22px]" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">Đăng xuất</TooltipContent>
        </Tooltip>
      </form>
    </aside>
  );
}

/** Same navigation as a vertical list, for the mobile drawer. */
export function NavList({ role, onNavigate }: { role: Role | null; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = activeHref(pathname);
  const items = NAV_ITEMS.filter((i) => !i.roles || (role && i.roles.includes(role)));
  return (
    <nav aria-label="Điều hướng chính" className="flex flex-col gap-1">
      {items.map((item) => {
        const isActive = active === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-full px-4 py-2.5 text-label-lg transition-colors duration-state-change",
              isActive
                ? "bg-rail-active text-on-rail"
                : "text-on-rail/80 hover:bg-rail-active/50 hover:text-on-rail",
            )}
          >
            <Icon name={item.icon} filled={isActive} className="text-[20px]" />
            {item.label}
          </Link>
        );
      })}
      <form action={signOutAction} className="mt-4">
        <button
          type="submit"
          className="flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-label-lg text-on-rail/80 hover:bg-rail-active/50 hover:text-on-rail"
        >
          <Icon name="logout" className="text-[20px]" />
          Đăng xuất
        </button>
      </form>
    </nav>
  );
}
