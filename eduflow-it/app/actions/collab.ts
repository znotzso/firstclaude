"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth";
import { appUrl, renderEmail, sendEmail } from "@/lib/email";
import { fmtTime, fmtWeekday, fromLocalInput } from "@/lib/format";
import { getAdminRepo, getRepo } from "@/lib/repo";
import { ActionError, confirmByPartner } from "@/lib/services";
import type { Role, TagColor } from "@/lib/types";
import { meetingSchema, partnerSchema } from "@/lib/validations";
import { canManagePartners, isManagerLike } from "@/lib/workflow";
import { run } from "./result";

/* ---------------- Partners ---------------- */

export async function savePartnerAction(
  id: string | null,
  values: Record<string, string>,
) {
  return run(async () => {
    const user = await requireUser();
    if (id && !canManagePartners(user))
      throw new ActionError("Chỉ Quản lý hoặc Kinh doanh B2B mới sửa được đối tác.");
    const parsed = partnerSchema.safeParse(values);
    if (!parsed.success) throw new ActionError(parsed.error.issues[0].message);
    const v = parsed.data;
    const input = {
      name: v.name,
      industry: v.industry || null,
      contactName: v.contactName || null,
      contactEmail: v.contactEmail || null,
      notes: v.notes || null,
    };
    const repo = await getRepo();
    if (id) await repo.updatePartner(id, input);
    else await repo.createPartner(input);
    refresh();
  });
}

/* ---------------- Partner confirmation (public) ---------------- */

export async function confirmPartnerAction(
  token: string,
  input: { name: string; decision: "approved" | "changes"; note: string },
) {
  return run(async () => {
    await confirmByPartner(getAdminRepo(), token, input);
    refresh();
  });
}

/* ---------------- Meetings ---------------- */

export async function createMeetingAction(values: {
  title: string;
  startsAt: string;
  endsAt: string;
  location: string;
  notes: string;
  ideaIds: string[];
  attendeeIds: string[];
}) {
  return run(async () => {
    const user = await requireUser();
    if (!isManagerLike(user))
      throw new ActionError("Chỉ Quản lý đào tạo mới lên lịch họp hội đồng.");
    const parsed = meetingSchema.safeParse(values);
    if (!parsed.success) throw new ActionError(parsed.error.issues[0].message);
    const v = parsed.data;
    const repo = await getRepo();
    const meeting = await repo.createMeeting({
      ...v,
      startsAt: fromLocalInput(v.startsAt),
      endsAt: fromLocalInput(v.endsAt),
      createdBy: user.id,
    });

    const [users, ideas] = await Promise.all([repo.listUsers(), repo.listIdeas()]);
    const agenda = ideas
      .filter((i) => meeting.ideaIds.includes(i.id))
      .map((i) => `• ${i.code} · ${i.title}`)
      .join("\n");
    const when = `${fmtWeekday(meeting.startsAt)}, ${fmtTime(meeting.startsAt)}–${fmtTime(meeting.endsAt)}`;
    const attendees = users.filter((u) => meeting.attendeeIds.includes(u.id));
    await repo.notify(
      attendees
        .filter((u) => u.id !== user.id)
        .map((u) => ({
          userId: u.id,
          type: "meeting",
          title: `Lịch họp: ${meeting.title}`,
          body: `${when} · ${meeting.location}`,
          ideaCode: null,
        })),
    );
    await sendEmail({
      to: attendees.map((u) => u.email),
      subject: `[EduFlow] Mời họp: ${meeting.title}`,
      html: renderEmail({
        heading: meeting.title,
        body: `Thời gian: ${when}\nĐịa điểm: ${meeting.location || "–"}\n\nChương trình họp:\n${agenda || "–"}\n\n${meeting.notes}`,
        cta: { label: "Xem lịch họp", href: appUrl("/meetings") },
      }),
    });
    refresh();
  });
}

export async function deleteMeetingAction(id: string) {
  return run(async () => {
    const user = await requireUser();
    if (!isManagerLike(user)) throw new ActionError("Chỉ Quản lý mới xóa lịch họp.");
    await (await getRepo()).deleteMeeting(id);
    refresh();
  });
}

/* ---------------- Admin ---------------- */

async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") throw new ActionError("Chỉ Quản trị viên mới thực hiện được.");
  return user;
}

export async function updateRoleAction(userId: string, role: Role) {
  return run(async () => {
    const admin = await requireAdmin();
    if (userId === admin.id && role !== "admin")
      throw new ActionError("Không thể tự bỏ quyền Quản trị của chính mình.");
    await (await getRepo()).updateUserRole(userId, role);
    refresh();
  });
}

export async function saveCategoryAction(id: string | null, name: string, tagColor: TagColor) {
  return run(async () => {
    await requireAdmin();
    if (name.trim().length < 2) throw new ActionError("Tên lĩnh vực quá ngắn.");
    await (await getRepo()).saveCategory({ id: id ?? undefined, name: name.trim(), tagColor });
    refresh();
  });
}

export async function saveCriteriaAction(list: { id: string; weight: number; active: boolean }[]) {
  return run(async () => {
    await requireAdmin();
    const total = list.filter((c) => c.active).reduce((s, c) => s + c.weight, 0);
    if (total !== 100)
      throw new ActionError(`Tổng trọng số các tiêu chí đang dùng phải bằng 100% (hiện ${total}%).`);
    await (await getRepo()).saveCriteria(list);
    refresh();
  });
}
