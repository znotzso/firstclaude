"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { transitionAction } from "@/app/actions/ideas";
import { Panel } from "@/components/ds";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { IdeaStatus } from "@/lib/types";
import { STATUS_META, type TransitionAction } from "@/lib/workflow";

export interface OfferedAction extends TransitionAction {
  blockedReason: string | null;
}

const VARIANT = {
  primary: "default",
  secondary: "tonal",
  danger: "destructive",
} as const;

/** "Bước tiếp theo": the transitions this user may take, with blocked reasons. */
export function TransitionPanel({
  ideaId,
  status,
  actions,
  hint,
}: {
  ideaId: string;
  status: IdeaStatus;
  actions: OfferedAction[];
  hint?: string;
}) {
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const [active, setActive] = useState<IdeaStatus | null>(null);

  if (actions.length === 0) return null;
  const needsNote = actions.some((a) => a.requiresNote && !a.blockedReason);
  const blocked = actions.filter((a) => a.blockedReason);

  const go = (a: OfferedAction) => {
    if (a.requiresNote && !note.trim()) {
      toast.error("Vui lòng nhập ghi chú cho người đề xuất.");
      return;
    }
    setActive(a.to);
    start(async () => {
      const res = await transitionAction(ideaId, a.to, note);
      setActive(null);
      if (!res.ok) toast.error("Chưa thực hiện được", { description: res.error });
      else {
        toast.success(`Đã chuyển sang “${STATUS_META[a.to].label}”.`);
        setNote("");
      }
    });
  };

  return (
    <Panel as="article">
      <header className="flex items-start justify-between gap-gutter-sm">
        <div>
          <h2 className="text-title-lg">Bước tiếp theo</h2>
          <p className="text-body-sm text-on-surface-variant">
            Hiện tại: {STATUS_META[status].label}
            {hint ? ` · ${hint}` : ""}
          </p>
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
          <Icon name="alt_route" className="text-[22px]" />
        </span>
      </header>

      {blocked.length > 0 && (
        <ul className="flex flex-col gap-gutter-xs rounded-md bg-tag-amber p-gutter-md text-body-sm text-on-tag-amber">
          {blocked.map((a) => (
            <li key={a.to} className="flex gap-2">
              <Icon name="info" className="text-[18px]" />
              <span>
                <b>{a.label}:</b> {a.blockedReason}
              </span>
            </li>
          ))}
        </ul>
      )}

      {needsNote && (
        <label className="flex flex-col gap-gutter-xs">
          <span className="text-label-md">Ghi chú (bắt buộc khi yêu cầu sửa / từ chối)</span>
          <Textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nhập nhận xét cho đội biên soạn…"
          />
        </label>
      )}

      <footer className="flex flex-wrap items-center justify-end gap-gutter-sm border-t border-surface-container-high pt-gutter-sm">
        {actions.map((a) => (
          <Button
            key={a.to}
            variant={VARIANT[a.intent]}
            size="sm"
            disabled={pending || Boolean(a.blockedReason)}
            onClick={() => go(a)}
          >
            {pending && active === a.to ? "Đang xử lý…" : a.label}
          </Button>
        ))}
      </footer>
    </Panel>
  );
}
