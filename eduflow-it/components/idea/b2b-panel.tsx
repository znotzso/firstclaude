"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createPartnerLinkAction, recordApprovalAction } from "@/app/actions/ideas";
import { Panel } from "@/components/ds";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { fmtDate, fmtDateTime } from "@/lib/format";
import type { ApprovalKind, B2BApproval, PartnerToken } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Phase 2: turn on once the public /confirm/[token] page exists. */
const PARTNER_LINK_ENABLED = false;
import { APPROVAL_LABELS } from "@/lib/workflow";

/** "Quyết định phê duyệt B2B" card: three sign-offs, then auto-approval. */
export function B2BPanel({
  ideaId,
  active,
  partnerName,
  learners,
  delivery,
  latest,
  myKinds,
  token,
}: {
  ideaId: string;
  active: boolean;
  partnerName: string;
  learners: number;
  delivery: string;
  latest: Record<ApprovalKind, B2BApproval | null>;
  myKinds: ApprovalKind[];
  token: PartnerToken | null;
}) {
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const [link, setLink] = useState<string | null>(null);

  // What this user signs when pressing the main button: their own lane first.
  const ownKind: ApprovalKind | null = myKinds.includes("expert")
    ? latest.expert?.decision === "approved"
      ? latest.business?.decision === "approved"
        ? null
        : "business"
      : "expert"
    : myKinds.includes("business") && latest.business?.decision !== "approved"
      ? "business"
      : null;

  const decide = (kind: ApprovalKind, decision: "approved" | "changes") =>
    start(async () => {
      const res = await recordApprovalAction(ideaId, kind, decision, note);
      if (!res.ok) toast.error("Chưa ghi nhận được", { description: res.error });
      else {
        toast.success(decision === "approved" ? `Đã ghi nhận: ${APPROVAL_LABELS[kind]} đồng ý.` : "Đã chuyển về bước Xây dựng để chỉnh sửa.");
        setNote("");
      }
    });

  const makeLink = () =>
    start(async () => {
      const res = await createPartnerLinkAction(ideaId);
      if (!res.ok) toast.error("Không tạo được link", { description: res.error });
      else {
        setLink(res.data.url);
        await navigator.clipboard.writeText(res.data.url).catch(() => {});
        toast.success("Đã tạo và sao chép link xác nhận cho đối tác.", {
          description: `Hiệu lực đến ${fmtDate(res.data.expiresAt)}.`,
        });
      }
    });

  return (
    <Panel as="article">
      <header className="flex items-start justify-between gap-gutter-sm">
        <div>
          <h2 className="text-title-lg">Quyết định phê duyệt B2B</h2>
          <p className="text-body-sm text-on-surface-variant">Hội đồng chuyên môn &amp; Kinh doanh · Đối tác</p>
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-orange text-on-rail">
          <Icon name="verified_user" className="text-[22px]" />
        </span>
      </header>

      <dl className="flex flex-col gap-gutter-sm rounded-md bg-surface-container-low p-gutter-md text-body-md">
        <div className="flex justify-between gap-2">
          <dt className="text-on-surface-variant">Đối tác yêu cầu</dt>
          <dd className="text-right text-title-sm">{partnerName}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-on-surface-variant">Quy mô học viên</dt>
          <dd className="text-title-sm tabular-nums">{learners} học viên</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-on-surface-variant">Hình thức</dt>
          <dd className="text-right text-title-sm">{delivery}</dd>
        </div>
      </dl>

      <ul className="flex flex-col gap-gutter-xs">
        {(Object.keys(APPROVAL_LABELS) as ApprovalKind[]).map((k) => {
          const a = latest[k];
          const ok = a?.decision === "approved";
          return (
            <li key={k} className="flex items-start gap-gutter-sm rounded-base p-1.5">
              <span
                className={cn(
                  "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full",
                  ok ? "bg-success text-on-success" : a ? "bg-tag-rose text-on-tag-rose" : "bg-surface-container-highest text-on-surface-variant",
                )}
              >
                <Icon name={ok ? "check" : a ? "undo" : "hourglass_empty"} className="text-[14px]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-label-md">{APPROVAL_LABELS[k]}</p>
                <p className="text-body-sm text-on-surface-variant">
                  {a
                    ? `${ok ? "Đồng ý" : "Yêu cầu sửa"} · ${a.decidedByName} · ${fmtDateTime(a.decidedAt)}`
                    : "Đang chờ"}
                </p>
                {a?.note && <p className="text-body-sm italic text-on-surface-variant">“{a.note}”</p>}
              </div>
              {active && !ok && myKinds.includes(k) && k !== ownKind && (
                <Button size="xs" variant="tonal" disabled={pending} onClick={() => decide(k, "approved")}>
                  Ghi nhận
                </Button>
              )}
            </li>
          );
        })}
      </ul>

      {/* Phase 2: partner confirmation link (needs the public /confirm/[token] page). */}
      {PARTNER_LINK_ENABLED && active && myKinds.includes("partner") && latest.partner?.decision !== "approved" && (
        <div className="flex flex-col gap-gutter-xs rounded-md border border-dashed border-outline-variant p-gutter-md">
          <p className="text-label-md">Link xác nhận cho đối tác</p>
          <p className="text-body-sm text-on-surface-variant">
            Đối tác mở link để xem đề cương và bấm xác nhận, không cần tài khoản.
          </p>
          {(link || token) && (
            <code className="truncate rounded-sm bg-surface-container px-2 py-1 font-mono text-mono-sm" title={link ?? undefined}>
              {link ?? `Link đang hiệu lực đến ${fmtDate(token!.expiresAt)}`}
            </code>
          )}
          <Button size="sm" variant="secondary" disabled={pending} onClick={makeLink} className="self-start">
            <Icon name="link" className="text-[18px]" /> {token || link ? "Tạo link mới" : "Tạo link xác nhận"}
          </Button>
        </div>
      )}

      {active && myKinds.length > 0 && (
        <>
          <label className="flex flex-col gap-gutter-xs">
            <span className="text-label-md">Ghi chú thẩm định</span>
            <Textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Nhập nhận xét cho đội biên soạn hoặc đối tác..."
            />
          </label>
          <footer className="flex items-center justify-end gap-gutter-sm border-t border-surface-container-high pt-gutter-sm">
            <Button
              variant="tonal"
              size="sm"
              disabled={pending}
              onClick={() => decide(ownKind ?? myKinds[0], "changes")}
            >
              Yêu cầu sửa
            </Button>
            <Button size="sm" disabled={pending || !ownKind} onClick={() => ownKind && decide(ownKind, "approved")}>
              {ownKind ? `Phê duyệt B2B (${ownKind === "expert" ? "Chuyên môn" : "Kinh doanh"})` : "Đã phê duyệt"}
            </Button>
          </footer>
        </>
      )}
    </Panel>
  );
}
