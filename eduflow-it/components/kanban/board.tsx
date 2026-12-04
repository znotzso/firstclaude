"use client";

import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { moveCardAction } from "@/app/actions/ideas";
import { Icon } from "@/components/icon";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import type { IdeaCard, IdeaStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { boardColumnOf, STATUS_META } from "@/lib/workflow";
import { IdeaCardView } from "./idea-card";

type Columns = Record<string, string[]>;

function group(cards: IdeaCard[], columns: IdeaStatus[]): Columns {
  const out: Columns = Object.fromEntries(columns.map((c) => [c, []]));
  for (const card of cards) {
    const s = card.idea.status;
    // Closed ideas share one optional "Đã đóng" column keyed as `rejected`.
    const col = s === "rejected" || s === "archived" ? "rejected" : boardColumnOf(s);
    if (col && out[col]) out[col].push(card.idea.id);
  }
  return out;
}

export function KanbanBoard({
  cards,
  columns,
  canReorder,
}: {
  cards: IdeaCard[];
  columns: { status: IdeaStatus; label: string }[];
  canReorder: boolean;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const statuses = useMemo(() => columns.map((c) => c.status), [columns]);
  const byId = useMemo(() => new Map(cards.map((c) => [c.idea.id, c])), [cards]);
  const [cols, setCols] = useState<Columns>(() => group(cards, statuses));
  const [activeId, setActiveId] = useState<string | null>(null);
  const origin = useRef<{ col: string; cols: Columns } | null>(null);

  // Server data wins whenever it changes (after an action or realtime event).
  const [synced, setSynced] = useState({ cards, statuses });
  if (synced.cards !== cards || synced.statuses !== statuses) {
    setSynced({ cards, statuses });
    setCols(group(cards, statuses));
  }

  // Live board when Supabase is configured.
  useEffect(() => {
    const sb = getSupabaseBrowser();
    if (!sb) return;
    const ch = sb
      .channel("ideas-board")
      .on("postgres_changes", { event: "*", schema: "public", table: "ideas" }, () =>
        router.refresh(),
      )
      .subscribe();
    return () => {
      sb.removeChannel(ch);
    };
  }, [router]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const findCol = (id: string): string | undefined =>
    id in cols ? id : Object.keys(cols).find((k) => cols[k].includes(id));

  function onDragStart(e: DragStartEvent) {
    const id = String(e.active.id);
    setActiveId(id);
    origin.current = { col: findCol(id) ?? "", cols };
  }

  function onDragOver(e: DragOverEvent) {
    const { active, over } = e;
    if (!over) return;
    const from = findCol(String(active.id));
    const to = findCol(String(over.id));
    if (!from || !to || from === to) return;
    setCols((prev) => {
      const fromItems = prev[from].filter((x) => x !== active.id);
      const toItems = [...prev[to]];
      const overIndex = toItems.indexOf(String(over.id));
      toItems.splice(overIndex >= 0 ? overIndex : toItems.length, 0, String(active.id));
      return { ...prev, [from]: fromItems, [to]: toItems };
    });
  }

  function onDragEnd(e: DragEndEvent) {
    const id = String(e.active.id);
    setActiveId(null);
    const start = origin.current;
    origin.current = null;
    if (!start || !e.over) {
      if (start) setCols(start.cols);
      return;
    }
    const col = findCol(id);
    if (!col) return;

    let items = cols[col];
    const overId = String(e.over.id);
    if (col === start.col) {
      if (!canReorder) {
        setCols(start.cols);
        return;
      }
      const oldIndex = items.indexOf(id);
      const newIndex = items.indexOf(overId);
      if (newIndex < 0 || oldIndex === newIndex) return;
      items = arrayMove(items, oldIndex, newIndex);
      setCols((prev) => ({ ...prev, [col]: items }));
    }

    const index = items.indexOf(id);
    const pos = (i: number) => byId.get(items[i])?.idea.kanbanPosition;
    const prev = index > 0 ? pos(index - 1) : undefined;
    const next = index < items.length - 1 ? pos(index + 1) : undefined;
    const position =
      prev !== undefined && next !== undefined
        ? (prev + next) / 2
        : prev !== undefined
          ? prev + 1
          : next !== undefined
            ? next - 1
            : 0;

    const card = byId.get(id);
    const target = col as IdeaStatus;
    startTransition(async () => {
      const res = await moveCardAction(id, target, position);
      if (!res.ok) {
        setCols(start.cols);
        toast.error("Không chuyển được thẻ", { description: res.error });
      } else if (col !== start.col && card) {
        toast.success(`${card.idea.code} → ${STATUS_META[target].label}`);
      }
    });
  }

  const active = activeId ? byId.get(activeId) : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        if (origin.current) setCols(origin.current.cols);
        origin.current = null;
        setActiveId(null);
      }}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            "Nhấn Space để nhấc thẻ, dùng phím mũi tên để di chuyển, Space để thả, Esc để hủy.",
        },
      }}
    >
      <div className="-mx-1 grid auto-cols-[minmax(248px,1fr)] grid-flow-col gap-gutter-md overflow-x-auto px-1 pb-2">
        {columns.map((c) => (
          <Column key={c.status} status={c.status} label={c.label} ids={cols[c.status] ?? []} byId={byId} activeId={activeId} />
        ))}
      </div>
      <DragOverlay dropAnimation={{ duration: 200, easing: "cubic-bezier(0.2, 0, 0, 1)" }}>
        {active ? <IdeaCardView card={active} overlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}

function Column({
  status,
  label,
  ids,
  byId,
  activeId,
}: {
  status: IdeaStatus;
  label: string;
  ids: string[];
  byId: Map<string, IdeaCard>;
  activeId: string | null;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div className="flex min-w-0 flex-col gap-gutter-md">
      <div className="flex items-center justify-between px-1">
        <h2 className="flex items-center gap-2 text-title-md">
          {label}
          <span className="rounded-full bg-surface-container px-2 text-label-sm text-on-surface-variant tabular-nums">
            {ids.length}
          </span>
        </h2>
        {status === "submitted" && (
          <Link
            href="/ideas/new"
            aria-label="Thêm ý tưởng mới"
            className="flex size-7 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container"
          >
            <Icon name="add" className="text-[20px]" />
          </Link>
        )}
      </div>
      <SortableContext id={status} items={ids} strategy={verticalListSortingStrategy}>
        <div
          ref={setNodeRef}
          className={cn(
            "flex min-h-32 flex-col gap-gutter-md rounded-md transition-colors duration-state-change",
            isOver && "bg-secondary-container/40 outline-2 outline-dashed outline-primary/40",
          )}
        >
          {ids.map((id) => {
            const card = byId.get(id);
            return card ? <SortableCard key={id} card={card} dragging={activeId === id} /> : null;
          })}
          {ids.length === 0 && (
            <p className="rounded-md border border-dashed border-outline-variant px-3 py-6 text-center text-body-sm text-on-surface-variant">
              Kéo thẻ vào đây
            </p>
          )}
        </div>
      </SortableContext>
    </div>
  );
}

function SortableCard({ card, dragging }: { card: IdeaCard; dragging: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: card.idea.id,
  });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      aria-roledescription="Thẻ ý tưởng có thể kéo"
      className="touch-manipulation rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <IdeaCardView card={card} dragging={dragging} />
    </div>
  );
}
