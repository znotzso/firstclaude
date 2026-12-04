"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { signInDemoAction, signOutAction } from "@/app/actions/auth";
import { markNotificationsReadAction } from "@/app/actions/ideas";
import { UserAvatar } from "@/components/ds";
import { Icon } from "@/components/icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { fmtRelative } from "@/lib/format";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import type { Notification, User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ROLE_LABELS } from "@/lib/workflow";
import { BrandMark, NavList } from "./rail";

const iconBtn =
  "relative flex size-9 items-center justify-center rounded-full text-on-surface-variant transition-colors duration-state-change hover:bg-surface-container hover:text-on-surface";

export function Topbar({
  user,
  notifications,
  demoUsers,
}: {
  user: User;
  notifications: Notification[];
  demoUsers: User[] | null;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-gutter-md bg-surface/90 px-gutter-lg backdrop-blur">
      <div className="flex max-w-md flex-1 items-center gap-gutter-md">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <button type="button" aria-label="Mở menu" className={cn(iconBtn, "lg:hidden")}>
              <Icon name="menu" className="text-[22px]" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 border-0 bg-rail p-gutter-lg text-on-rail">
            <SheetTitle className="mb-gutter-lg flex items-center gap-2 text-on-rail">
              <BrandMark className="size-8" /> EduFlow IT
            </SheetTitle>
            <NavList role={user.role} onNavigate={() => setMenuOpen(false)} />
          </SheetContent>
        </Sheet>
        <SearchBox />
      </div>

      <div className="flex items-center gap-gutter-sm sm:gap-gutter-md">
        <Notifications userId={user.id} items={notifications} />
        <div className="hidden h-6 w-px bg-outline-variant sm:block" />
        <UserMenu user={user} demoUsers={demoUsers} />
      </div>
    </header>
  );
}

function SearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  // Keep the box in step with the URL (back/forward, clearing filters).
  const [seen, setSeen] = useState(params);
  if (seen !== params) {
    setSeen(params);
    setQ(params.get("q") ?? "");
  }

  return (
    <form
      role="search"
      className="relative flex flex-1 items-center"
      onSubmit={(e) => {
        e.preventDefault();
        const next = new URLSearchParams(pathname === "/ideas" ? params : undefined);
        if (q.trim()) next.set("q", q.trim());
        else next.delete("q");
        router.push(`/ideas${next.size ? `?${next}` : ""}`);
      }}
    >
      <Icon
        name="search"
        className="pointer-events-none absolute left-3.5 text-[20px] text-on-surface-variant"
      />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Tìm kiếm ý tưởng đào tạo, kỹ năng..."
        aria-label="Tìm kiếm ý tưởng đào tạo"
        className="w-full rounded-full border-0 bg-surface-container-lowest py-gutter-sm pr-gutter-md pl-10 text-body-md shadow-sm placeholder:text-on-surface-variant focus:ring-2 focus:ring-primary focus:outline-none"
      />
    </form>
  );
}

function Notifications({ userId, items }: { userId: string; items: Notification[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const unread = items.filter((n) => !n.readAt).length;

  // Live updates when Supabase is configured.
  useEffect(() => {
    const sb = getSupabaseBrowser();
    if (!sb) return;
    const ch = sb
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        () => router.refresh(),
      )
      .subscribe();
    return () => {
      sb.removeChannel(ch);
    };
  }, [userId, router]);

  return (
    <Popover
      onOpenChange={(open) => {
        if (!open && unread > 0) start(async () => void (await markNotificationsReadAction()));
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={unread ? `Thông báo (${unread} chưa đọc)` : "Thông báo"}
          className={iconBtn}
        >
          <Icon name="notifications" className="text-[22px]" />
          {unread > 0 && (
            <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-accent-orange" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] rounded-md p-0">
        <div className="flex items-center justify-between border-b border-surface-container-high px-gutter-md py-3">
          <p className="text-title-md">Thông báo</p>
          {unread > 0 && (
            <span className="text-label-sm text-on-surface-variant">
              {pending ? "Đang cập nhật…" : `${unread} chưa đọc`}
            </span>
          )}
        </div>
        <ul className="max-h-[420px] overflow-y-auto py-1">
          {items.length === 0 && (
            <li className="px-gutter-md py-6 text-center text-body-md text-on-surface-variant">
              Chưa có thông báo nào.
            </li>
          )}
          {items.map((n) => {
            const content = (
              <div className="flex gap-3 px-gutter-md py-2.5">
                <span
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    n.readAt ? "bg-transparent" : "bg-accent-orange",
                  )}
                />
                <div className="min-w-0">
                  <p className="text-title-sm">{n.title}</p>
                  <p className="line-clamp-2 text-body-sm text-on-surface-variant">{n.body}</p>
                  <p className="mt-0.5 text-label-sm text-outline">{fmtRelative(n.createdAt)}</p>
                </div>
              </div>
            );
            return (
              <li key={n.id} className="hover:bg-surface-container-low">
                {n.ideaCode ? <Link href={`/ideas/${n.ideaCode}`}>{content}</Link> : content}
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function UserMenu({ user, demoUsers }: { user: User; demoUsers: User[] | null }) {
  const pathname = usePathname();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-gutter-sm rounded-full px-2 py-1 transition-colors duration-state-change hover:bg-surface-container"
        >
          <UserAvatar user={user} size={32} />
          <span className="hidden text-label-lg sm:inline">{user.fullName}</span>
          <Icon name="expand_more" className="text-[20px] text-on-surface-variant" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>
          <p className="text-title-sm">{user.fullName}</p>
          <p className="text-body-sm font-normal text-on-surface-variant">
            {ROLE_LABELS[user.role]}
          </p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {demoUsers && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Icon name="switch_account" className="text-[18px]" /> Đổi vai trò (demo)
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-64">
              {demoUsers.map((u) => (
                <DropdownMenuItem
                  key={u.id}
                  disabled={u.id === user.id}
                  onSelect={() => void signInDemoAction(u.id, pathname)}
                >
                  <UserAvatar user={u} size={24} />
                  <div>
                    <p className="text-label-md">{u.fullName}</p>
                    <p className="text-body-sm text-on-surface-variant">{ROLE_LABELS[u.role]}</p>
                  </div>
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}
        <DropdownMenuItem onSelect={() => void signOutAction()}>
          <Icon name="logout" className="text-[18px]" /> Đăng xuất
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
