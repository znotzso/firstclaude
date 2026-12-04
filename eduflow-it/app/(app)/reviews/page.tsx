import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CodeChip, EmptyState, PageHeader, Panel, SegmentTag, StatusTag } from "@/components/ds";
import { Icon } from "@/components/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { fmtDateTime, fmtRelative } from "@/lib/format";
import { buildQueue, QUEUE_SECTIONS } from "@/lib/queue";
import { getRepo } from "@/lib/repo";
import type { IdeaDetail } from "@/lib/types";
import { ROLE_LABELS } from "@/lib/workflow";

export const metadata: Metadata = { title: "Việc cần duyệt" };

const ACTIVE = new Set(["draft", "submitted", "building", "review", "b2b_pending"]);

export default function ReviewsPage() {
  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        title="Việc cần duyệt"
        description={
          <Suspense fallback="Đang tải…">
            <Subtitle />
          </Suspense>
        }
      />
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <Queue />
      </Suspense>
    </div>
  );
}

async function Subtitle() {
  const user = await requireUser();
  return <>Những việc đang chờ bạn với vai trò {ROLE_LABELS[user.role]}, việc quá hạn được xếp lên đầu.</>;
}

async function Queue() {
  const user = await requireUser();
  const repo = await getRepo();
  const ideas = (await repo.listIdeas()).filter(
    (i) => ACTIVE.has(i.status) && (i.status !== "draft" || i.ownerId === user.id),
  );
  const details = (await Promise.all(ideas.map((i) => repo.getIdeaDetail(i.code)))).filter(
    (d): d is IdeaDetail => d !== null,
  );
  const items = buildQueue(user, details);

  const sections = QUEUE_SECTIONS.map((s) => ({ ...s, items: items.filter((i) => i.kind === s.kind) })).filter(
    (s) => s.items.length > 0,
  );

  if (sections.length === 0) {
    return (
      <Panel>
        <EmptyState icon="task_alt" title="Không còn việc nào chờ bạn">
          Mọi đề xuất đã được xử lý. Quay lại{" "}
          <Link href="/ideas" className="text-primary hover:underline">
            bảng ý tưởng
          </Link>
          .
        </EmptyState>
      </Panel>
    );
  }

  return (
    <div className="grid grid-cols-1 items-start gap-gutter-lg xl:grid-cols-2">
      {sections.map((s) => (
        <Panel key={s.kind}>
          <div className="flex items-start gap-gutter-sm">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-tag-violet text-on-tag-violet">
              <Icon name={s.icon} className="text-[22px]" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-headline text-headline-sm">
                {s.title} <span className="text-on-surface-variant tabular-nums">({s.items.length})</span>
              </h2>
              <p className="text-body-sm text-on-surface-variant">{s.hint}</p>
            </div>
          </div>
          <ul className="flex flex-col divide-y divide-surface-container">
            {s.items.map(({ idea, reason, dueAt, overdue }) => (
              <li key={idea.id} className="relative flex flex-col gap-1.5 py-gutter-sm first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2">
                  <CodeChip>{idea.code}</CodeChip>
                  <SegmentTag segment={idea.segment} />
                  <StatusTag status={idea.status} size="sm" />
                  {dueAt && (
                    <span
                      className={`ml-auto inline-flex items-center gap-1 text-label-sm ${overdue ? "text-error" : "text-on-surface-variant"}`}
                      title={fmtDateTime(dueAt)}
                    >
                      <Icon name={overdue ? "alarm" : "schedule"} className="text-[16px]" />
                      {overdue ? "Quá hạn " : "Hạn "}
                      {fmtRelative(dueAt)}
                    </span>
                  )}
                </div>
                <Link
                  href={`/ideas/${idea.code}`}
                  className="text-title-md after:absolute after:inset-0 after:content-[''] hover:text-primary"
                >
                  {idea.title}
                </Link>
                <p className="text-body-sm text-on-surface-variant">{reason}</p>
              </li>
            ))}
          </ul>
        </Panel>
      ))}
    </div>
  );
}
