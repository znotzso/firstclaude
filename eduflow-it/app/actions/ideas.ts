"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getRepo } from "@/lib/repo";
import {
  ActionError,
  addComment,
  assignReviewers,
  createPartnerLink,
  moveCard,
  recordApproval,
  submitReview,
  transitionIdea,
} from "@/lib/services";
import { createSupabaseServer } from "@/lib/supabase/server";
import type { ApprovalKind, IdeaStatus, Recommendation } from "@/lib/types";
import { ideaSchema, reviewSchema, type IdeaFormValues } from "@/lib/validations";
import { canEditIdea, isManagerLike } from "@/lib/workflow";
import { run } from "./result";

const MAX_UPLOAD = 10 * 1024 * 1024;

async function resolvePartner(
  repo: Awaited<ReturnType<typeof getRepo>>,
  segment: string,
  partnerId: string | null | undefined,
  newPartnerName: string | undefined,
): Promise<string | null> {
  if (segment !== "enterprise") return null;
  if (partnerId) return partnerId;
  if (newPartnerName?.trim()) {
    const p = await repo.createPartner({
      name: newPartnerName.trim(),
      industry: null,
      contactName: null,
      contactEmail: null,
      notes: null,
    });
    return p.id;
  }
  return null;
}

function parseIdea(values: IdeaFormValues) {
  const parsed = ideaSchema.safeParse(values);
  if (!parsed.success) {
    throw new ActionError(parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.");
  }
  return parsed.data;
}

/** Create an idea as a draft, optionally sending it straight to triage. */
export async function createIdeaAction(values: IdeaFormValues, submit: boolean) {
  return run(async () => {
    const user = await requireUser();
    const repo = await getRepo();
    const v = parseIdea(values);
    const partnerId = await resolvePartner(repo, v.segment, v.partnerId, v.newPartnerName);
    const idea = await repo.createIdea(
      {
        title: v.title,
        summary: v.summary,
        objectives: v.objectives,
        segment: v.segment,
        categoryId: v.categoryId,
        partnerId,
        deliveryMode: v.deliveryMode,
        targetLearners: v.targetLearners,
        plannedHours: v.plannedHours,
        plannedLaunch: v.plannedLaunch || null,
      },
      user.id,
      "draft",
    );
    await repo.replaceModules(idea.id, v.modules);
    await repo.addHistory({
      ideaId: idea.id,
      fromStatus: null,
      toStatus: "draft",
      actorId: user.id,
      actorName: user.fullName,
      note: "Tạo ý tưởng",
    });
    if (submit) await transitionIdea(repo, user, idea.id, "submitted");
    return { code: idea.code };
  });
}

export async function updateIdeaAction(ideaId: string, values: IdeaFormValues) {
  return run(async () => {
    const user = await requireUser();
    const repo = await getRepo();
    const idea = await repo.getIdea(ideaId);
    if (!idea) throw new ActionError("Không tìm thấy ý tưởng.");
    if (!canEditIdea(user, idea))
      throw new ActionError("Bạn không thể chỉnh sửa ý tưởng ở trạng thái này.");
    const v = parseIdea(values);
    const partnerId = await resolvePartner(repo, v.segment, v.partnerId, v.newPartnerName);
    await repo.updateIdea(ideaId, {
      title: v.title,
      summary: v.summary,
      objectives: v.objectives,
      segment: v.segment,
      categoryId: v.categoryId,
      partnerId,
      deliveryMode: v.deliveryMode,
      targetLearners: v.targetLearners,
      plannedHours: v.plannedHours,
      plannedLaunch: v.plannedLaunch || null,
    });
    await repo.replaceModules(ideaId, v.modules);
    refresh();
    return { code: idea.code };
  });
}

export async function checkSimilarAction(title: string, excludeId?: string) {
  if (title.trim().length < 5) return [];
  await requireUser();
  return (await getRepo()).findSimilar(title, excludeId);
}

export async function moveCardAction(ideaId: string, to: IdeaStatus, position: number) {
  return run(async () => {
    const user = await requireUser();
    await moveCard(await getRepo(), user, ideaId, to, position);
    refresh();
  });
}

export async function transitionAction(ideaId: string, to: IdeaStatus, note: string) {
  return run(async () => {
    const user = await requireUser();
    await transitionIdea(await getRepo(), user, ideaId, to, note.trim());
    refresh();
  });
}

export async function assignReviewersAction(
  ideaId: string,
  reviewerIds: string[],
  dueAt: string | null,
) {
  return run(async () => {
    const user = await requireUser();
    await assignReviewers(await getRepo(), user, ideaId, reviewerIds, dueAt);
    refresh();
  });
}

export async function submitReviewAction(
  ideaId: string,
  input: { recommendation: Recommendation; comment: string; scores: Record<string, number> },
) {
  return run(async () => {
    const user = await requireUser();
    const parsed = reviewSchema.safeParse(input);
    if (!parsed.success)
      throw new ActionError(parsed.error.issues[0]?.message ?? "Phiếu chấm không hợp lệ.");
    await submitReview(await getRepo(), user, ideaId, parsed.data);
    refresh();
  });
}

export async function recordApprovalAction(
  ideaId: string,
  kind: ApprovalKind,
  decision: "approved" | "changes",
  note: string,
) {
  return run(async () => {
    const user = await requireUser();
    await recordApproval(await getRepo(), user, ideaId, kind, decision, note.trim());
    refresh();
  });
}

export async function createPartnerLinkAction(ideaId: string) {
  return run(async () => {
    const user = await requireUser();
    const link = await createPartnerLink(await getRepo(), user, ideaId);
    refresh();
    return link;
  });
}

export async function addCommentAction(ideaId: string, body: string) {
  return run(async () => {
    const user = await requireUser();
    await addComment(await getRepo(), user, ideaId, body);
    refresh();
  });
}

export async function uploadAttachmentAction(formData: FormData) {
  return run(async () => {
    const user = await requireUser();
    const repo = await getRepo();
    const ideaId = String(formData.get("ideaId") ?? "");
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0)
      throw new ActionError("Chưa chọn tệp.");
    if (file.size > MAX_UPLOAD) throw new ActionError("Tệp tối đa 10 MB.");
    const idea = await repo.getIdea(ideaId);
    if (!idea) throw new ActionError("Không tìm thấy ý tưởng.");

    let storagePath: string | null = null;
    if (repo.mode === "supabase") {
      const supabase = await createSupabaseServer();
      const safe = file.name.normalize("NFD").replace(/[^\w.-]+/g, "_");
      storagePath = `${ideaId}/${crypto.randomUUID()}-${safe}`;
      const { error } = await supabase.storage
        .from("attachments")
        .upload(storagePath, file, { contentType: file.type || undefined });
      if (error) throw new ActionError(`Tải tệp thất bại: ${error.message}`);
    }
    await repo.addAttachment({
      ideaId,
      name: file.name,
      size: file.size,
      storagePath,
      uploadedBy: user.id,
    });
    refresh();
  });
}

export async function deleteAttachmentAction(attachmentId: string) {
  return run(async () => {
    const user = await requireUser();
    const repo = await getRepo();
    const att = await repo.getAttachment(attachmentId);
    if (!att) throw new ActionError("Không tìm thấy tệp.");
    if (att.uploadedBy !== user.id && !isManagerLike(user))
      throw new ActionError("Chỉ người tải lên hoặc Quản lý mới xóa được tệp.");
    if (repo.mode === "supabase" && att.storagePath) {
      const supabase = await createSupabaseServer();
      await supabase.storage.from("attachments").remove([att.storagePath]);
    }
    await repo.removeAttachment(attachmentId);
    refresh();
  });
}

export async function markNotificationsReadAction() {
  return run(async () => {
    const user = await requireUser();
    await (await getRepo()).markNotificationsRead(user.id);
    refresh();
  });
}
