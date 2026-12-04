import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CodeChip, Panel, ProgressBar, SegmentTag, StatusTag, Tag, UserAvatar } from "@/components/ds";
import { Icon } from "@/components/icon";
import { Activity } from "@/components/idea/activity";
import { B2BPanel } from "@/components/idea/b2b-panel";
import { AssignReviewers, ReviewForm } from "@/components/idea/review-panels";
import { Stepper } from "@/components/idea/stepper";
import { TransitionPanel, type OfferedAction } from "@/components/idea/transition-panel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { fmtDate, fmtDateTime, fmtHours, fmtRelative } from "@/lib/format";
import { getRepo } from "@/lib/repo";
import type { IdeaDetail } from "@/lib/types";
import {
  approvalKindsFor,
  canEditIdea,
  canTransition,
  candidateActions,
  DELIVERY_LABELS,
  isManagerLike,
  labRatio,
  latestApprovals,
  MIN_LAB_RATIO,
  MIN_REVIEWERS,
  progressOf,
  readinessChecks,
  RECOMMENDATION_LABELS,
  stepsFor,
  summarizeReviews,
  totalHours,
  weightedScore,
} from "@/lib/workflow";

export async function generateMetadata({ params }: PageProps<"/ideas/[code]">): Promise<Metadata> {
  const { code } = await params;
  return { title: decodeURIComponent(code).toUpperCase() };
}

export default function IdeaPage({ params }: PageProps<"/ideas/[code]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <IdeaDetailView params={params} />
    </Suspense>
  );
}

function DetailSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-gutter-lg xl:grid-cols-12">
      <div className="flex flex-col gap-gutter-lg xl:col-span-8">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
      <Skeleton className="h-96 rounded-xl xl:col-span-4" />
    </div>
  );
}

async function IdeaDetailView({ params }: { params: PageProps<"/ideas/[code]">["params"] }) {
  const { code } = await params;
  const user = await requireUser();
  const repo = await getRepo();
  const [detail, users] = await Promise.all([
    repo.getIdeaDetail(decodeURIComponent(code)),
    repo.listUsers(),
  ]);
  if (!detail) notFound();
  if (detail.idea.status === "draft" && detail.idea.ownerId !== user.id && !isManagerLike(user)) notFound();

  const { idea, modules, reviews, assignments, criteria, approvals } = detail;
  const enterprise = idea.segment === "enterprise";
  const ctx = {
    modules,
    attachmentCount: detail.attachments.length,
    reviews,
    assignments,
    criteria,
    approvals,
  };
  const summary = summarizeReviews(idea.segment, reviews, assignments, criteria);
  const hours = totalHours(modules);
  const ratio = labRatio(modules);
  const progress = progressOf({ idea, modules, attachmentCount: detail.attachments.length });
  const latest = latestApprovals(approvals);

  // Offered transitions: hide what this user can never do; explain what is blocked.
  const offered: OfferedAction[] = candidateActions(idea)
    .map((a) => ({ a, r: canTransition(user, idea, a.to, ctx) }))
    .filter(({ r }) => r.ok || r.kind === "condition")
    .map(({ a, r }) => ({ ...a, blockedReason: r.ok ? null : r.reason }))
    // B2B approval has its own card; keep only the "send back" route there.
    .filter((a) => !(idea.status === "b2b_pending" && a.to === "approved"));

  const stepNotes: Record<string, string> = {};
  if (summary.average !== null)
    stepNotes.review = `${summary.passed ? "Đạt" : "Điểm TB"} ${summary.average.toFixed(1)}/10`;
  if (idea.status === "b2b_pending") {
    const n = Object.values(latest).filter((x) => x?.decision === "approved").length;
    stepNotes.b2b = `Đã có ${n}/3 xác nhận`;
  }
  if (idea.plannedLaunch && idea.status !== "launched")
    stepNotes.launch = `Dự kiến ${fmtDate(idea.plannedLaunch)}`;
  if (idea.status === "building" && idea.revisionRequested) stepNotes.building = "Cần chỉnh sửa";

  const myAssignment = assignments.find((a) => a.reviewerId === user.id);
  const myReview = reviews.find((r) => r.reviewerId === user.id) ?? null;
  const reviewerCandidates = users.filter((u) => ["reviewer", "manager", "admin"].includes(u.role));

  return (
    <div className="grid grid-cols-1 items-start gap-gutter-lg xl:grid-cols-12">
      <div className="flex min-w-0 flex-col gap-gutter-lg xl:col-span-8">
        {/* Title card */}
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <Link href="/ideas" className="inline-flex items-center gap-1.5 text-label-md text-primary hover:underline">
              <Icon name="arrow_back" className="text-[18px]" /> Quay lại bảng ý tưởng
            </Link>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <CodeChip>{idea.code}</CodeChip>
              {idea.revisionRequested && <Tag color="rose">Cần chỉnh sửa</Tag>}
              <StatusTag status={idea.status} />
              {canEditIdea(user, idea) && (
                <Button asChild variant="outline" size="sm">
                  <Link href={`/ideas/${idea.code}/edit`}>
                    <Icon name="edit" className="text-[18px]" /> Chỉnh sửa
                  </Link>
                </Button>
              )}
            </div>
          </div>
          <div>
            <h1 className="mb-gutter-xs font-headline text-headline-lg">{idea.title}</h1>
            <p className="max-w-prose text-body-lg text-on-surface-variant">{idea.summary}</p>
          </div>
          <Meta detail={detail} />
          <Stepper
            title={enterprise ? "Luồng phê duyệt Doanh nghiệp (B2B)" : "Luồng phê duyệt Cá nhân (B2C)"}
            steps={stepsFor(idea)}
            notes={stepNotes}
          />
        </Panel>

        {/* Curriculum */}
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-headline-md">Khung đề cương đề xuất ({hours} giờ)</h2>
            <span className="text-label-md text-primary">
              {modules.length} học phần • Lab {Math.round(ratio * 100)}%
            </span>
          </div>
          {idea.objectives && (
            <div className="rounded-md border-l-4 border-primary-container bg-surface-container-low p-gutter-md">
              <p className="mb-1 text-label-md text-on-surface-variant">Mục tiêu đầu ra</p>
              <p className="text-body-md whitespace-pre-line">{idea.objectives}</p>
            </div>
          )}
          {modules.length === 0 ? (
            <p className="rounded-md border border-dashed border-outline-variant p-gutter-md text-center text-body-md text-on-surface-variant">
              Chưa có học phần nào.
            </p>
          ) : (
            <ol className="flex flex-col gap-gutter-sm">
              {modules.map((m, i) => (
                <li key={m.id} className="flex items-start justify-between gap-gutter-md rounded-md bg-surface-container-low p-gutter-md">
                  <div>
                    <h3 className="text-title-md">
                      Học phần {i + 1}: {m.title}
                    </h3>
                    {m.description && <p className="mt-1 text-body-md text-on-surface-variant">{m.description}</p>}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-mono-sm text-on-surface-variant tabular-nums">{fmtHours(m.hours)}</p>
                    <p className="text-label-sm text-on-tag-emerald tabular-nums">Lab {m.labHours}h</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
          {modules.length > 0 && (
            <div className="flex items-center gap-gutter-sm">
              <ProgressBar
                value={ratio * 100}
                label="Tỷ lệ lab"
                barClassName={ratio >= MIN_LAB_RATIO ? "bg-success" : "bg-warning"}
              />
              <span className="shrink-0 text-label-sm text-on-surface-variant">
                Lab {Math.round(ratio * 100)}% / cần {Math.round(MIN_LAB_RATIO * 100)}%
              </span>
            </div>
          )}
        </Panel>

        {["draft", "submitted", "building"].includes(idea.status) && (
          <Readiness detail={detail} progress={progress} />
        )}

        <Activity
          ideaId={idea.id}
          comments={detail.comments}
          attachments={detail.attachments}
          history={detail.history}
          users={users.filter((u) => u.id !== user.id).map((u) => ({ id: u.id, fullName: u.fullName }))}
          me={user.id}
          canDeleteAll={isManagerLike(user)}
          demo={repo.mode === "demo"}
        />
      </div>

      <aside className="flex flex-col gap-gutter-md xl:sticky xl:top-20 xl:col-span-4">
        {enterprise && (idea.status === "b2b_pending" || approvals.length > 0) && (
          <B2BPanel
            ideaId={idea.id}
            active={idea.status === "b2b_pending"}
            partnerName={detail.partner?.name ?? "–"}
            learners={idea.targetLearners}
            delivery={DELIVERY_LABELS[idea.deliveryMode]}
            latest={latest}
            myKinds={approvalKindsFor(user)}
            token={detail.partnerToken}
          />
        )}

        <TransitionPanel ideaId={idea.id} status={idea.status} actions={offered} />

        {idea.status === "review" && myAssignment && (
          <ReviewForm ideaId={idea.id} criteria={criteria} existing={myReview} />
        )}

        {(reviews.length > 0 || idea.status === "review") && (
          <ScoreCard detail={detail} summary={summary} />
        )}

        {idea.status === "review" && isManagerLike(user) && (
          <AssignReviewers
            ideaId={idea.id}
            candidates={reviewerCandidates}
            assigned={assignments.map((a) => a.reviewerId)}
            required={MIN_REVIEWERS[idea.segment]}
          />
        )}

        {detail.partner && <PartnerCard detail={detail} />}
      </aside>
    </div>
  );
}

function Meta({ detail }: { detail: IdeaDetail }) {
  const { idea, owner, category, partner } = detail;
  return (
    <dl className="flex flex-wrap items-center gap-x-gutter-lg gap-y-gutter-sm text-body-md">
      {owner && (
        <div className="flex items-center gap-2">
          <UserAvatar user={owner} size={28} />
          <div>
            <dt className="text-label-sm text-on-surface-variant">Người đề xuất</dt>
            <dd className="text-label-md">{owner.fullName}</dd>
          </div>
        </div>
      )}
      {category && (
        <div>
          <dt className="sr-only">Lĩnh vực</dt>
          <dd><Tag color={category.tagColor}>{category.name}</Tag></dd>
        </div>
      )}
      <div>
        <dt className="sr-only">Phân khúc</dt>
        <dd><SegmentTag segment={idea.segment} /></dd>
      </div>
      {partner && (
        <div className="flex items-center gap-1 text-on-surface-variant">
          <Icon name="domain" className="text-[18px]" />
          <dt className="sr-only">Đối tác</dt>
          <dd className="text-label-md text-on-surface">{partner.name}</dd>
        </div>
      )}
      <div className="flex items-center gap-1 text-on-surface-variant">
        <Icon name="groups" className="text-[18px]" />
        <dt className="sr-only">Học viên</dt>
        <dd className="tabular-nums">{idea.targetLearners} học viên</dd>
      </div>
      <div className="flex items-center gap-1 text-on-surface-variant">
        <Icon name="cast_for_education" className="text-[18px]" />
        <dt className="sr-only">Hình thức</dt>
        <dd>{DELIVERY_LABELS[idea.deliveryMode]}</dd>
      </div>
      <div className="flex items-center gap-1 text-on-surface-variant">
        <Icon name="update" className="text-[18px]" />
        <dt className="sr-only">Cập nhật</dt>
        <dd title={fmtDateTime(idea.updatedAt)}>Cập nhật {fmtRelative(idea.updatedAt)}</dd>
      </div>
    </dl>
  );
}

function Readiness({ detail, progress }: { detail: IdeaDetail; progress: number }) {
  const checks = readinessChecks({
    idea: detail.idea,
    modules: detail.modules,
    attachmentCount: detail.attachments.length,
  });
  return (
    <Panel>
      <div className="flex items-center justify-between">
        <h2 className="text-title-lg">Mức hoàn thiện hồ sơ</h2>
        <span className="font-headline text-headline-md text-primary tabular-nums">{progress}%</span>
      </div>
      <ProgressBar value={progress} label="Mức hoàn thiện" />
      <ul className="grid gap-gutter-sm sm:grid-cols-2">
        {checks.map((c) => (
          <li key={c.key} className="flex items-start gap-2 text-body-md">
            <Icon
              name={c.ok ? "check_circle" : c.requiredForReview ? "error" : "radio_button_unchecked"}
              filled={c.ok}
              className={c.ok ? "text-[20px] text-success" : c.requiredForReview ? "text-[20px] text-warning" : "text-[20px] text-outline"}
            />
            <span className={c.ok ? undefined : "text-on-surface-variant"}>
              {c.label}
              {!c.ok && c.requiredForReview && <span className="text-on-tag-amber"> · bắt buộc trước khi thẩm định</span>}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function ScoreCard({
  detail,
  summary,
}: {
  detail: IdeaDetail;
  summary: ReturnType<typeof summarizeReviews>;
}) {
  const { reviews, assignments, criteria } = detail;
  const active = criteria.filter((c) => c.active);
  const perCriterion = active.map((c) => {
    const vals = reviews.map((r) => r.scores[c.id]).filter((v): v is number => typeof v === "number");
    return { c, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null };
  });
  const lastReview = [...reviews].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
  const pendingReviewers = assignments.filter((a) => !reviews.some((r) => r.reviewerId === a.reviewerId));

  return (
    <Panel>
      <h3 className="text-title-md">Điểm đánh giá chuyên môn</h3>
      <div className="flex items-center gap-gutter-md">
        <span className="font-display text-display-lg text-primary tabular-nums">
          {summary.average !== null ? summary.average.toFixed(1) : "–"}
        </span>
        <div>
          <p className="text-title-sm">{summary.verdict}</p>
          <p className="text-body-sm text-on-surface-variant">
            {summary.approveCount}/{summary.submitted} chuyên gia đồng thuận · {summary.submitted}/
            {Math.max(summary.assigned, summary.required)} phiếu
          </p>
        </div>
      </div>
      {reviews.length > 0 && (
        <ul className="flex flex-col gap-2">
          {perCriterion.map(({ c, avg }) => (
            <li key={c.id} className="flex flex-col gap-1">
              <div className="flex justify-between text-body-sm">
                <span>{c.name}</span>
                <span className="tabular-nums text-on-surface-variant">{avg !== null ? avg.toFixed(1) : "–"}</span>
              </div>
              <ProgressBar value={(avg ?? 0) * 10} label={c.name} />
            </li>
          ))}
        </ul>
      )}
      <ul className="flex flex-col gap-gutter-sm border-t border-surface-container-high pt-gutter-sm">
        {reviews.map((r) => (
          <li key={r.id} className="flex items-start gap-gutter-sm">
            {r.reviewer && <UserAvatar user={r.reviewer} size={32} />}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-label-md">{r.reviewer?.fullName}</p>
                <Tag
                  size="sm"
                  color={r.recommendation === "approve" ? "emerald" : r.recommendation === "revise" ? "amber" : "rose"}
                >
                  {RECOMMENDATION_LABELS[r.recommendation]}
                </Tag>
                <span className="ml-auto font-mono text-mono-sm tabular-nums">
                  {weightedScore(r, criteria).toFixed(1)}
                </span>
              </div>
              {r.comment && <p className="text-body-sm text-on-surface-variant">{r.comment}</p>}
            </div>
          </li>
        ))}
        {pendingReviewers.map((a) => (
          <li key={a.reviewerId} className="flex items-center gap-gutter-sm opacity-70">
            {a.reviewer && <UserAvatar user={a.reviewer} size={32} />}
            <p className="text-label-md">{a.reviewer?.fullName}</p>
            <Tag size="sm" color="neutral">Chưa chấm</Tag>
          </li>
        ))}
        {reviews.length === 0 && pendingReviewers.length === 0 && (
          <li className="text-body-sm text-on-surface-variant">Chưa phân công chuyên gia.</li>
        )}
      </ul>
      {lastReview?.reviewer && (
        <p className="text-body-sm text-on-surface-variant">
          Phiếu gần nhất: {lastReview.reviewer.fullName} · {fmtRelative(lastReview.submittedAt)}
        </p>
      )}
    </Panel>
  );
}

function PartnerCard({ detail }: { detail: IdeaDetail }) {
  const p = detail.partner!;
  return (
    <Panel className="gap-gutter-sm">
      <div className="flex items-center gap-gutter-sm">
        <span className="flex size-10 items-center justify-center rounded-md bg-tag-amber text-on-tag-amber">
          <Icon name="domain" className="text-[22px]" />
        </span>
        <div>
          <h3 className="text-title-md">{p.name}</h3>
          <p className="text-body-sm text-on-surface-variant">{p.industry ?? "Đối tác doanh nghiệp"}</p>
        </div>
      </div>
      {(p.contactName || p.contactEmail) && (
        <p className="text-body-md">
          <span className="text-on-surface-variant">Liên hệ:</span> {p.contactName}
          {p.contactEmail && (
            <>
              {" · "}
              <a href={`mailto:${p.contactEmail}`} className="text-primary hover:underline">{p.contactEmail}</a>
            </>
          )}
        </p>
      )}
    </Panel>
  );
}

