"use client";

import Link from "next/link";
import { toast } from "sonner";
import { AvatarStack, ProgressBar, SegmentTag, Tag } from "@/components/ds";
import { Icon } from "@/components/icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { IdeaCard as Card } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Kanban card: the design's `card-elevated` (or `card-interactive` when highlighted). */
export function IdeaCardView({
  card,
  dragging,
  overlay,
}: {
  card: Card;
  dragging?: boolean;
  overlay?: boolean;
}) {
  const { idea } = card;
  return (
    <article
      className={cn(
        "group relative flex flex-col gap-gutter-sm rounded-md bg-surface-container-lowest p-gutter-md shadow-sm transition-shadow duration-state-change",
        "hover:ring-2 hover:ring-secondary-container focus-within:ring-2 focus-within:ring-primary",
        idea.revisionRequested && "ring-2 ring-tag-rose",
        dragging && "opacity-40",
        overlay && "rotate-2 shadow-drag ring-2 ring-primary",
      )}
    >
      <header className="flex items-center justify-between gap-gutter-sm">
        {card.category ? (
          <Tag color={card.category.tagColor} className="max-w-[75%] truncate">
            <span className="truncate">{card.category.name}</span>
          </Tag>
        ) : (
          <span />
        )}
        <CardMenu code={idea.code} />
      </header>

      <div>
        <h3 className="mb-1 text-title-sm">
          {/* The stretched link makes the whole card clickable. */}
          <Link
            href={`/ideas/${idea.code}`}
            className="outline-none after:absolute after:inset-0 after:rounded-md"
            draggable={false}
          >
            {idea.title}
          </Link>
        </h3>
        <p className="line-clamp-2 text-body-sm text-on-surface-variant">{idea.summary}</p>
      </div>

      <div className="flex flex-col gap-1.5 pt-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            {idea.revisionRequested ? (
              <Tag color="rose" size="sm">Cần chỉnh sửa</Tag>
            ) : idea.status === "launched" ? (
              <Tag color="emerald" size="sm">Đang triển khai</Tag>
            ) : idea.status === "b2b_pending" && card.progress >= 90 ? (
              <Tag color="emerald" size="sm">Sẵn sàng duyệt</Tag>
            ) : (
              <SegmentTag segment={idea.segment} />
            )}
            {card.partnerName && (
              <span className="truncate text-label-sm text-on-surface-variant">
                {card.partnerName}
              </span>
            )}
          </div>
          <span className="text-label-md tabular-nums">{card.progress}%</span>
        </div>
        <ProgressBar value={card.progress} label={`Hoàn thiện ${card.progress}%`} />
      </div>

      <footer className="flex items-center justify-between pt-1">
        <AvatarStack people={card.people} />
        <div className="flex items-center gap-gutter-sm text-on-surface-variant tabular-nums">
          <span className="font-mono text-[11px] text-outline">{idea.code}</span>
          <span className="inline-flex items-center gap-0.5 text-label-sm" title="Tệp đính kèm">
            <Icon name="attach_file" className="text-[16px]" />
            {card.attachmentCount}
          </span>
          <span className="inline-flex items-center gap-0.5 text-label-sm" title="Bình luận">
            <Icon name="chat_bubble" className="text-[15px]" />
            {card.commentCount}
          </span>
        </div>
      </footer>
    </article>
  );
}

function CardMenu({ code }: { code: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Tùy chọn cho ${code}`}
          onPointerDown={(e) => e.stopPropagation()}
          className="relative z-10 flex size-7 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
        >
          <Icon name="more_horiz" className="text-[20px]" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link href={`/ideas/${code}`}>
            <Icon name="open_in_new" className="text-[18px]" /> Mở chi tiết
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/ideas/${code}/edit`}>
            <Icon name="edit" className="text-[18px]" /> Chỉnh sửa
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={async () => {
            await navigator.clipboard.writeText(`${location.origin}/ideas/${code}`);
            toast.success("Đã sao chép link ý tưởng.");
          }}
        >
          <Icon name="link" className="text-[18px]" /> Sao chép link
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
