"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { assignReviewersAction, submitReviewAction } from "@/app/actions/ideas";
import { Panel, UserAvatar } from "@/components/ds";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Recommendation, Review, ReviewCriterion, User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { RECOMMENDATION_LABELS, ROLE_LABELS, weightedScore } from "@/lib/workflow";

/** Manager picks the expert panel for an idea in review. */
export function AssignReviewers({
  ideaId,
  candidates,
  assigned,
  required,
}: {
  ideaId: string;
  candidates: User[];
  assigned: string[];
  required: number;
}) {
  const [selected, setSelected] = useState<string[]>(assigned);
  const [due, setDue] = useState("");
  const [pending, start] = useTransition();
  const changed =
    selected.length !== assigned.length || selected.some((s) => !assigned.includes(s));

  return (
    <Panel>
      <div className="flex items-center justify-between">
        <h2 className="text-title-md">Hội đồng thẩm định</h2>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-label-sm tabular-nums",
            selected.length >= required ? "bg-tag-emerald text-on-tag-emerald" : "bg-tag-amber text-on-tag-amber",
          )}
        >
          {selected.length}/{required} tối thiểu
        </span>
      </div>
      <ul className="flex flex-col gap-1">
        {candidates.map((u) => {
          const checked = selected.includes(u.id);
          return (
            <li key={u.id}>
              <label className="flex cursor-pointer items-center gap-gutter-sm rounded-base p-1.5 hover:bg-surface-container-low">
                <Checkbox
                  checked={checked}
                  onCheckedChange={(v) =>
                    setSelected((s) => (v ? [...s, u.id] : s.filter((x) => x !== u.id)))
                  }
                />
                <UserAvatar user={u} size={28} />
                <span className="min-w-0">
                  <span className="block text-label-md">{u.fullName}</span>
                  <span className="block truncate text-body-sm text-on-surface-variant">
                    {u.title ?? ROLE_LABELS[u.role]}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <label className="flex flex-col gap-gutter-xs">
        <span className="text-label-md">Hạn chấm điểm</span>
        <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
      </label>
      <Button
        size="sm"
        className="self-end"
        disabled={pending || !changed}
        onClick={() =>
          start(async () => {
            const res = await assignReviewersAction(
              ideaId,
              selected,
              due ? new Date(`${due}T17:00:00+07:00`).toISOString() : null,
            );
            if (!res.ok) toast.error("Chưa phân công được", { description: res.error });
            else toast.success("Đã cập nhật hội đồng và gửi thông báo cho chuyên gia.");
          })
        }
      >
        {pending ? "Đang lưu…" : "Lưu phân công"}
      </Button>
    </Panel>
  );
}

const REC_STYLES: Record<Recommendation, string> = {
  approve: "data-[on=true]:bg-tag-emerald data-[on=true]:text-on-tag-emerald data-[on=true]:ring-on-tag-emerald",
  revise: "data-[on=true]:bg-tag-amber data-[on=true]:text-on-tag-amber data-[on=true]:ring-on-tag-amber",
  reject: "data-[on=true]:bg-tag-rose data-[on=true]:text-on-tag-rose data-[on=true]:ring-on-tag-rose",
};

/** Scorecard for an assigned reviewer: 1–10 per weighted criterion. */
export function ReviewForm({
  ideaId,
  criteria,
  existing,
}: {
  ideaId: string;
  criteria: ReviewCriterion[];
  existing: Review | null;
}) {
  const active = criteria.filter((c) => c.active);
  const [scores, setScores] = useState<Record<string, number>>(
    () => existing?.scores ?? Object.fromEntries(active.map((c) => [c.id, 7])),
  );
  const [rec, setRec] = useState<Recommendation>(existing?.recommendation ?? "approve");
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [pending, start] = useTransition();
  const total = weightedScore({ scores }, criteria);

  return (
    <Panel className="ring-2 ring-secondary-container">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-title-md">Phiếu chấm của bạn</h2>
          <p className="text-body-sm text-on-surface-variant">
            {existing ? "Bạn đã chấm, có thể cập nhật lại." : "Bạn được phân công thẩm định ý tưởng này."}
          </p>
        </div>
        <span className="font-display text-headline-lg text-primary tabular-nums">{total.toFixed(1)}</span>
      </div>

      <ul className="flex flex-col gap-gutter-md">
        {active.map((c) => (
          <li key={c.id} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor={`score-${c.id}`} className="text-label-md">
                {c.name} <span className="font-normal text-on-surface-variant">· {c.weight}%</span>
              </label>
              <span className="font-mono text-mono-sm tabular-nums">{scores[c.id] ?? "–"}/10</span>
            </div>
            <input
              id={`score-${c.id}`}
              type="range"
              min={1}
              max={10}
              step={0.5}
              value={scores[c.id] ?? 7}
              onChange={(e) => setScores((s) => ({ ...s, [c.id]: Number(e.target.value) }))}
              className="w-full accent-primary"
            />
            <p className="text-body-sm text-on-surface-variant">{c.description}</p>
          </li>
        ))}
      </ul>

      <fieldset className="flex flex-col gap-gutter-xs">
        <legend className="mb-1 text-label-md">Khuyến nghị</legend>
        <div className="grid grid-cols-3 gap-gutter-xs">
          {(Object.keys(RECOMMENDATION_LABELS) as Recommendation[]).map((r) => (
            <button
              key={r}
              type="button"
              data-on={rec === r}
              aria-pressed={rec === r}
              onClick={() => setRec(r)}
              className={cn(
                "rounded-full bg-surface-container px-2 py-1.5 text-label-md ring-1 ring-transparent transition-colors duration-state-change",
                REC_STYLES[r],
              )}
            >
              {RECOMMENDATION_LABELS[r]}
            </button>
          ))}
        </div>
      </fieldset>

      <Textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Nhận xét chuyên môn…" />

      <Button
        size="sm"
        className="self-end"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await submitReviewAction(ideaId, { recommendation: rec, comment, scores });
            if (!res.ok) toast.error("Chưa gửi được phiếu", { description: res.error });
            else toast.success("Đã gửi phiếu thẩm định.");
          })
        }
      >
        <Icon name="send" className="text-[18px]" /> {existing ? "Cập nhật phiếu" : "Gửi phiếu chấm"}
      </Button>
    </Panel>
  );
}
