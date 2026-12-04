import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Panel, ProgressRing, TAG_BAR, TAG_CLASSES } from "@/components/ds";
import { Icon } from "@/components/icon";
import { KanbanBoard } from "@/components/kanban/board";
import { FilterMenu, SegmentSwitch } from "@/components/kanban/filters";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { fmtTime, fmtWeekday } from "@/lib/format";
import { getRepo } from "@/lib/repo";
import type { IdeaCard, IdeaStatus, Meeting, Segment, TagColor } from "@/lib/types";
import { BOARD_COLUMNS, isManagerLike } from "@/lib/workflow";

export const metadata: Metadata = { title: "Bảng ý tưởng" };

export default function IdeasPage({ searchParams }: PageProps<"/ideas">) {
  return (
    <div className="grid grid-cols-1 items-start gap-gutter-lg xl:grid-cols-12">
      <section className="flex min-w-0 flex-col gap-gutter-lg rounded-xl bg-surface-container-low p-gutter-md sm:p-gutter-lg xl:col-span-8 2xl:col-span-9">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <h1 className="font-headline text-headline-lg">Ý tưởng đào tạo</h1>
            <Suspense fallback={<Skeleton className="h-8 w-56 rounded-full" />}>
              <SegmentSwitch />
            </Suspense>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <Suspense fallback={<Skeleton className="size-10 rounded-full" />}>
              <Filters />
            </Suspense>
            <Button asChild>
              <Link href="/ideas/new">
                <Icon name="add" className="text-[20px]" /> Tạo ý tưởng
              </Link>
            </Button>
          </div>
        </div>
        <Suspense fallback={<BoardSkeleton />}>
          <Board searchParams={searchParams} />
        </Suspense>
      </section>

      <aside className="flex flex-col gap-gutter-md xl:col-span-4 2xl:col-span-3">
        <Suspense fallback={<Skeleton className="h-[480px] rounded-xl" />}>
          <Insights searchParams={searchParams} />
        </Suspense>
      </aside>
    </div>
  );
}

async function Filters() {
  const categories = await (await getRepo()).listCategories();
  return <FilterMenu categories={categories} />;
}

type SP = PageProps<"/ideas">["searchParams"];

async function readFilter(searchParams: SP) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const segment = one("segment");
  return {
    segment: segment === "individual" || segment === "enterprise" ? (segment as Segment) : undefined,
    categoryId: one("category"),
    q: one("q"),
    mine: one("mine") === "1",
    closed: one("closed") === "1",
  };
}

async function Board({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const f = await readFilter(searchParams);
  const repo = await getRepo();
  const cards = await repo.listIdeaCards(
    {
      segment: f.segment,
      categoryId: f.categoryId,
      q: f.q,
      ownerId: f.mine ? user.id : undefined,
      includeClosed: f.closed,
    },
    user.id,
  );
  let columns = BOARD_COLUMNS.filter(
    (c) => !(f.segment === "individual" && c.status === "b2b_pending"),
  );
  if (f.closed) columns = [...columns, { status: "rejected" as IdeaStatus, label: "Đã đóng" }];

  const drafts = cards.filter((c) => c.idea.status === "draft");
  return (
    <div className="flex flex-col gap-gutter-md">
      {f.q && (
        <p className="text-body-md text-on-surface-variant">
          Kết quả cho “<b className="text-on-surface">{f.q}</b>”: {cards.length} ý tưởng ·{" "}
          <Link href="/ideas" className="text-primary hover:underline">Xóa tìm kiếm</Link>
        </p>
      )}
      {drafts.length > 0 && <Drafts drafts={drafts} />}
      <KanbanBoard cards={cards} columns={columns} canReorder={isManagerLike(user)} />
    </div>
  );
}

function Drafts({ drafts }: { drafts: IdeaCard[] }) {
  return (
    <div className="flex flex-wrap items-center gap-gutter-sm rounded-md bg-surface-container-lowest px-gutter-md py-gutter-sm shadow-sm">
      <Icon name="edit_note" className="text-[20px] text-on-surface-variant" />
      <span className="text-label-md text-on-surface-variant">Nháp của bạn:</span>
      {drafts.map((d) => (
        <Link
          key={d.idea.id}
          href={`/ideas/${d.idea.code}`}
          className="rounded-full bg-surface-container px-3 py-1 text-label-md hover:bg-surface-container-high"
        >
          {d.idea.title}
        </Link>
      ))}
    </div>
  );
}

function BoardSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-gutter-md">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-40 rounded-md" />
          <Skeleton className="h-40 rounded-md" />
        </div>
      ))}
    </div>
  );
}

async function Insights({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const f = await readFilter(searchParams);
  const repo = await getRepo();
  const [cards, meetings] = await Promise.all([
    repo.listIdeaCards({ segment: f.segment, includeClosed: true }, user.id),
    repo.listMeetings(),
  ]);
  const live = cards.filter((c) => !["draft", "rejected", "archived"].includes(c.idea.status));
  const count = (s: IdeaStatus[]) => cards.filter((c) => s.includes(c.idea.status)).length;
  const avg = live.length ? live.reduce((s, c) => s + c.progress, 0) / live.length : 0;

  const segmentLabel =
    f.segment === "enterprise"
      ? { title: "Khối Doanh nghiệp (B2B)", icon: "domain", tone: "bg-accent-orange" }
      : f.segment === "individual"
        ? { title: "Khối Cá nhân (B2C)", icon: "person", tone: "bg-on-tag-blue" }
        : { title: "Toàn bộ danh mục", icon: "dashboard", tone: "bg-primary-container" };

  const metrics: { label: string; value: number; color: TagColor }[] = [
    { label: "Tổng số", value: cards.filter((c) => c.idea.status !== "draft").length, color: "blue" },
    { label: "Đã duyệt", value: count(["approved", "launched"]), color: "amber" },
    { label: "Đang soạn", value: count(["submitted", "building"]), color: "rose" },
    { label: "Chờ B2B", value: count(["b2b_pending"]), color: "violet" },
  ];

  const next = nextMeeting(meetings);

  return (
    <>
      <Panel className="gap-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-md rounded-md bg-surface-container-low p-gutter-md">
          <div>
            <p className="text-label-sm text-on-surface-variant uppercase">Đang chọn</p>
            <h2 className="text-title-md">{segmentLabel.title}</h2>
          </div>
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-full text-on-rail ${segmentLabel.tone}`}>
            <Icon name={segmentLabel.icon} className="text-[22px]" />
          </span>
        </div>
        <div className="flex justify-center py-gutter-sm">
          <ProgressRing value={avg} caption="Hoàn thiện TB" />
        </div>
        <div className="flex flex-col gap-gutter-sm">
          <h3 className="text-title-md">Tổng hợp ý tưởng</h3>
          <div className="grid grid-cols-2 gap-gutter-sm">
            {metrics.map((m) => (
              <div key={m.label} className={`flex flex-col gap-1 rounded-md p-gutter-md ${TAG_CLASSES[m.color]}`}>
                <span className="text-label-sm uppercase">{m.label}</span>
                <div className="flex items-center gap-2">
                  <span className={`h-5 w-1 rounded-full ${TAG_BAR[m.color]}`} />
                  <span className="font-headline text-headline-md text-on-surface tabular-nums">{m.value}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Panel>
      <MeetingCard meeting={next} />
    </>
  );
}

function MeetingCard({ meeting }: { meeting: Meeting | null }) {
  return (
    <Panel className="p-gutter-md">
      {meeting ? (
        <>
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
                <Icon name="schedule" className="text-[22px]" />
              </span>
              <div>
                <p className="text-body-sm text-on-surface-variant">{fmtWeekday(meeting.startsAt)}</p>
                <p className="text-title-sm tabular-nums">
                  {fmtTime(meeting.startsAt)} – {fmtTime(meeting.endsAt)}
                </p>
              </div>
            </div>
          </div>
          <div className="h-px bg-surface-container-high" />
          <div className="flex items-center justify-between gap-gutter-sm p-1">
            <div className="flex items-center gap-gutter-sm">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-tag-blue text-on-tag-blue">
                <Icon name="groups" className="text-[22px]" />
              </span>
              <div>
                <p className="text-body-sm text-on-surface-variant">Hội đồng thẩm định · {meeting.ideaIds.length} hồ sơ</p>
                <p className="text-title-sm">{meeting.title}</p>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="flex items-center gap-gutter-sm">
          <span className="flex size-10 items-center justify-center rounded-md bg-surface-container text-on-surface-variant">
            <Icon name="event_busy" className="text-[22px]" />
          </span>
          <div className="flex-1">
            <p className="text-title-sm">Chưa có lịch họp sắp tới</p>
            <p className="text-body-sm text-on-surface-variant">Đặt lịch họp sẽ có ở Phase 2.</p>
          </div>
        </div>
      )}
    </Panel>
  );
}

/** The first meeting that has not ended yet (meetings come sorted by start time). */
function nextMeeting<T extends { endsAt: string }>(meetings: T[]): T | null {
  const now = Date.now();
  return meetings.find((m) => new Date(m.endsAt).getTime() >= now) ?? null;
}
