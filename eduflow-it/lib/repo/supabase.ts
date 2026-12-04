/* eslint-disable @typescript-eslint/no-explicit-any -- rows come untyped from PostgREST and are mapped below */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildCards } from "./build";
import type { Repo } from "./types";
import type {
  Attachment,
  B2BApproval,
  Category,
  Comment,
  Idea,
  IdeaModule,
  Meeting,
  Notification,
  Partner,
  PartnerToken,
  Review,
  ReviewAssignment,
  ReviewCriterion,
  StatusChange,
  User,
} from "../types";

type Row = Record<string, any>;

/* ---------------- row mappers ---------------- */

const toUser = (r: Row): User => ({
  id: r.id,
  email: r.email,
  fullName: r.full_name || r.email,
  avatarUrl: r.avatar_url,
  role: r.role,
  title: r.title,
});
const toCategory = (r: Row): Category => ({ id: r.id, name: r.name, tagColor: r.tag_color });
const toPartner = (r: Row): Partner => ({
  id: r.id,
  name: r.name,
  industry: r.industry,
  contactName: r.contact_name,
  contactEmail: r.contact_email,
  notes: r.notes,
  createdAt: r.created_at,
});
const toIdea = (r: Row): Idea => ({
  id: r.id,
  code: r.code,
  title: r.title,
  summary: r.summary,
  objectives: r.objectives,
  segment: r.segment,
  categoryId: r.category_id,
  partnerId: r.partner_id,
  deliveryMode: r.delivery_mode,
  targetLearners: r.target_learners,
  plannedHours: r.planned_hours,
  status: r.status,
  revisionRequested: r.revision_requested,
  ownerId: r.owner_id,
  kanbanPosition: r.kanban_position,
  plannedLaunch: r.planned_launch,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  submittedAt: r.submitted_at,
  decidedAt: r.decided_at,
});
const fromIdea = (p: Partial<Idea>): Row => {
  const map: Record<string, string> = {
    title: "title",
    summary: "summary",
    objectives: "objectives",
    segment: "segment",
    categoryId: "category_id",
    partnerId: "partner_id",
    deliveryMode: "delivery_mode",
    targetLearners: "target_learners",
    plannedHours: "planned_hours",
    status: "status",
    revisionRequested: "revision_requested",
    ownerId: "owner_id",
    kanbanPosition: "kanban_position",
    plannedLaunch: "planned_launch",
    submittedAt: "submitted_at",
    decidedAt: "decided_at",
  };
  const row: Row = {};
  for (const [k, v] of Object.entries(p)) if (map[k]) row[map[k]] = v;
  return row;
};
const toModule = (r: Row): IdeaModule => ({
  id: r.id,
  ideaId: r.idea_id,
  title: r.title,
  description: r.description,
  hours: Number(r.hours),
  labHours: Number(r.lab_hours),
  sortOrder: r.sort_order,
});
const toCriterion = (r: Row): ReviewCriterion => ({
  id: r.id,
  name: r.name,
  description: r.description,
  weight: r.weight,
  active: r.active,
  sortOrder: r.sort_order,
});
const toAssignment = (r: Row): ReviewAssignment => ({
  ideaId: r.idea_id,
  reviewerId: r.reviewer_id,
  assignedAt: r.assigned_at,
  dueAt: r.due_at,
});
const toReview = (r: Row): Review => ({
  id: r.id,
  ideaId: r.idea_id,
  reviewerId: r.reviewer_id,
  recommendation: r.recommendation,
  comment: r.comment,
  scores: r.scores ?? {},
  submittedAt: r.submitted_at,
});
const toApproval = (r: Row): B2BApproval => ({
  id: r.id,
  ideaId: r.idea_id,
  kind: r.kind,
  decision: r.decision,
  note: r.note,
  decidedBy: r.decided_by,
  decidedByName: r.decided_by_name,
  decidedAt: r.decided_at,
});
const toToken = (r: Row): PartnerToken => ({
  token: r.token,
  ideaId: r.idea_id,
  expiresAt: r.expires_at,
  usedAt: r.used_at,
});
const toHistory = (r: Row): StatusChange => ({
  id: r.id,
  ideaId: r.idea_id,
  fromStatus: r.from_status,
  toStatus: r.to_status,
  actorId: r.actor_id,
  actorName: r.actor_name,
  note: r.note,
  createdAt: r.created_at,
});
const toComment = (r: Row): Comment => ({
  id: r.id,
  ideaId: r.idea_id,
  authorId: r.author_id,
  body: r.body,
  createdAt: r.created_at,
});
const toAttachment = (r: Row): Attachment => ({
  id: r.id,
  ideaId: r.idea_id,
  name: r.name,
  size: Number(r.size),
  storagePath: r.storage_path,
  uploadedBy: r.uploaded_by,
  createdAt: r.created_at,
});
const toMeeting = (r: Row): Meeting => ({
  id: r.id,
  title: r.title,
  startsAt: r.starts_at,
  endsAt: r.ends_at,
  location: r.location,
  notes: r.notes,
  ideaIds: r.idea_ids ?? [],
  attendeeIds: r.attendee_ids ?? [],
  createdBy: r.created_by,
});
const toNotification = (r: Row): Notification => ({
  id: r.id,
  userId: r.user_id,
  type: r.type,
  title: r.title,
  body: r.body,
  ideaCode: r.idea_code,
  readAt: r.read_at,
  createdAt: r.created_at,
});

/** Throw on PostgREST errors so Server Actions can report them. */
function must(res: { data: unknown; error: { message: string } | null }): any {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export function supabaseRepo(db: SupabaseClient): Repo {
  const listUsers = async (): Promise<User[]> =>
    must(await db.from("profiles").select("*").order("full_name")).map(toUser);

  return {
    mode: "supabase",

    async getUser(id) {
      const r = must(await db.from("profiles").select("*").eq("id", id).maybeSingle());
      return r ? toUser(r) : null;
    },
    listUsers,
    async updateUserRole(id, role) {
      must(await db.from("profiles").update({ role }).eq("id", id));
    },

    async listCategories() {
      return must(await db.from("categories").select("*").order("name")).map(toCategory);
    },
    async saveCategory(c) {
      const row = { name: c.name, tag_color: c.tagColor };
      if (c.id) must(await db.from("categories").update(row).eq("id", c.id));
      else must(await db.from("categories").insert(row));
    },
    async listCriteria() {
      return must(await db.from("review_criteria").select("*").order("sort_order")).map(toCriterion);
    },
    async saveCriteria(list) {
      for (const c of list) {
        must(await db.from("review_criteria").update({ weight: c.weight, active: c.active }).eq("id", c.id));
      }
    },

    async listPartners() {
      return must(await db.from("partners").select("*").order("name")).map(toPartner);
    },
    async createPartner(input) {
      const r = must(
        await db
          .from("partners")
          .insert({
            name: input.name,
            industry: input.industry,
            contact_name: input.contactName,
            contact_email: input.contactEmail,
            notes: input.notes,
          })
          .select()
          .single(),
      );
      return toPartner(r);
    },
    async updatePartner(id, input) {
      must(
        await db
          .from("partners")
          .update({
            name: input.name,
            industry: input.industry,
            contact_name: input.contactName,
            contact_email: input.contactEmail,
            notes: input.notes,
          })
          .eq("id", id),
      );
    },

    async listIdeaCards(filter, viewerId) {
      const [ideas, modules, attachments, comments, assignments, users, categories, partners] =
        await Promise.all([
          db.from("ideas").select("*"),
          db.from("idea_modules").select("idea_id, hours, lab_hours"),
          db.from("attachments").select("idea_id"),
          db.from("comments").select("idea_id"),
          db.from("review_assignments").select("idea_id, reviewer_id"),
          db.from("profiles").select("*"),
          db.from("categories").select("*"),
          db.from("partners").select("id, name"),
        ]);
      return buildCards(
        {
          ideas: must(ideas).map(toIdea),
          modules: must(modules).map((m: Row) => ({
            ideaId: m.idea_id,
            hours: Number(m.hours),
            labHours: Number(m.lab_hours),
          })),
          attachments: must(attachments).map((a: Row) => ({ ideaId: a.idea_id })),
          comments: must(comments).map((c: Row) => ({ ideaId: c.idea_id })),
          assignments: must(assignments).map((a: Row) => ({
            ideaId: a.idea_id,
            reviewerId: a.reviewer_id,
          })),
          users: must(users).map(toUser),
          categories: must(categories).map(toCategory),
          partners: must(partners).map((p: Row) => ({ id: p.id, name: p.name })),
        },
        filter,
        viewerId,
      );
    },
    async listIdeas() {
      return must(await db.from("ideas").select("*")).map(toIdea);
    },
    async getIdea(id) {
      const r = must(await db.from("ideas").select("*").eq("id", id).maybeSingle());
      return r ? toIdea(r) : null;
    },
    async getIdeaDetail(code) {
      const row = must(await db.from("ideas").select("*").ilike("code", code).maybeSingle());
      if (!row) return null;
      const idea = toIdea(row);
      const id = idea.id;
      const [cat, partner, mods, atts, coms, hist, asg, revs, apps, crit, tokens, users] =
        await Promise.all([
          db.from("categories").select("*").eq("id", idea.categoryId).maybeSingle(),
          idea.partnerId
            ? db.from("partners").select("*").eq("id", idea.partnerId).maybeSingle()
            : Promise.resolve({ data: null, error: null }),
          db.from("idea_modules").select("*").eq("idea_id", id).order("sort_order"),
          db.from("attachments").select("*").eq("idea_id", id).order("created_at"),
          db.from("comments").select("*").eq("idea_id", id).order("created_at"),
          db.from("status_history").select("*").eq("idea_id", id).order("created_at"),
          db.from("review_assignments").select("*").eq("idea_id", id),
          db.from("reviews").select("*").eq("idea_id", id),
          db.from("b2b_approvals").select("*").eq("idea_id", id).order("decided_at"),
          db.from("review_criteria").select("*").order("sort_order"),
          db
            .from("partner_tokens")
            .select("*")
            .eq("idea_id", id)
            .is("used_at", null)
            .order("expires_at", { ascending: false })
            .limit(1),
          listUsers(),
        ]);
      const user = (uid: string | null) => users.find((u: User) => u.id === uid) ?? null;
      const tokenRows = tokens.error ? [] : (tokens.data ?? []);
      return {
        idea,
        category: cat.data ? toCategory(cat.data) : null,
        partner: partner.data ? toPartner(partner.data) : null,
        owner: user(idea.ownerId),
        modules: must(mods).map(toModule),
        attachments: must(atts).map(toAttachment),
        comments: must(coms).map((c: Row) => {
          const cm = toComment(c);
          return { ...cm, author: user(cm.authorId) };
        }),
        history: must(hist).map(toHistory),
        assignments: must(asg).map((a: Row) => {
          const x = toAssignment(a);
          return { ...x, reviewer: user(x.reviewerId) };
        }),
        reviews: must(revs).map((r: Row) => {
          const x = toReview(r);
          return { ...x, reviewer: user(x.reviewerId) };
        }),
        approvals: must(apps).map(toApproval),
        criteria: must(crit).map(toCriterion),
        partnerToken: tokenRows[0] ? toToken(tokenRows[0]) : null,
      };
    },
    async createIdea(input, ownerId, status) {
      const now = new Date().toISOString();
      const r = must(
        await db
          .from("ideas")
          .insert({
            ...fromIdea(input),
            owner_id: ownerId,
            status,
            submitted_at: status === "submitted" ? now : null,
          })
          .select()
          .single(),
      );
      return toIdea(r);
    },
    async updateIdea(id, patch) {
      const r = must(
        await db
          .from("ideas")
          .update({ ...fromIdea(patch), updated_at: new Date().toISOString() })
          .eq("id", id)
          .select()
          .single(),
      );
      return toIdea(r);
    },
    async replaceModules(ideaId, modules) {
      must(await db.from("idea_modules").delete().eq("idea_id", ideaId));
      if (modules.length) {
        must(
          await db.from("idea_modules").insert(
            modules.map((m, i) => ({
              idea_id: ideaId,
              title: m.title,
              description: m.description,
              hours: m.hours,
              lab_hours: m.labHours,
              sort_order: i,
            })),
          ),
        );
      }
    },
    async findSimilar(title, excludeId) {
      const res = await db.rpc("similar_ideas", { q: title, exclude: excludeId ?? null });
      return (res.data ?? []) as Pick<Idea, "code" | "title" | "status">[];
    },

    async addHistory(c) {
      must(
        await db.from("status_history").insert({
          idea_id: c.ideaId,
          from_status: c.fromStatus,
          to_status: c.toStatus,
          actor_id: c.actorId,
          actor_name: c.actorName,
          note: c.note,
        }),
      );
    },
    async listHistory() {
      return must(await db.from("status_history").select("*")).map(toHistory);
    },

    async addComment(ideaId, authorId, body) {
      const r = must(
        await db
          .from("comments")
          .insert({ idea_id: ideaId, author_id: authorId, body })
          .select()
          .single(),
      );
      return toComment(r);
    },
    async addAttachment(a) {
      const r = must(
        await db
          .from("attachments")
          .insert({
            idea_id: a.ideaId,
            name: a.name,
            size: a.size,
            storage_path: a.storagePath,
            uploaded_by: a.uploadedBy,
          })
          .select()
          .single(),
      );
      return toAttachment(r);
    },
    async getAttachment(id) {
      const r = must(await db.from("attachments").select("*").eq("id", id).maybeSingle());
      return r ? toAttachment(r) : null;
    },
    async removeAttachment(id) {
      must(await db.from("attachments").delete().eq("id", id));
    },

    async setAssignments(ideaId, reviewerIds, dueAt) {
      const current = must(
        await db.from("review_assignments").select("reviewer_id").eq("idea_id", ideaId),
      ).map((r: Row) => r.reviewer_id as string);
      const remove = current.filter((r: string) => !reviewerIds.includes(r));
      const add = reviewerIds.filter((r) => !current.includes(r));
      if (remove.length) {
        must(
          await db
            .from("review_assignments")
            .delete()
            .eq("idea_id", ideaId)
            .in("reviewer_id", remove),
        );
      }
      if (add.length) {
        must(
          await db
            .from("review_assignments")
            .insert(add.map((r) => ({ idea_id: ideaId, reviewer_id: r, due_at: dueAt }))),
        );
      }
    },
    async listAssignmentsFor(reviewerId) {
      return must(
        await db.from("review_assignments").select("*").eq("reviewer_id", reviewerId),
      ).map(toAssignment);
    },
    async saveReview(r) {
      must(
        await db.from("reviews").upsert(
          {
            idea_id: r.ideaId,
            reviewer_id: r.reviewerId,
            recommendation: r.recommendation,
            comment: r.comment,
            scores: r.scores,
            submitted_at: new Date().toISOString(),
          },
          { onConflict: "idea_id,reviewer_id" },
        ),
      );
    },

    async addApproval(a) {
      must(
        await db.from("b2b_approvals").insert({
          idea_id: a.ideaId,
          kind: a.kind,
          decision: a.decision,
          note: a.note,
          decided_by: a.decidedBy,
          decided_by_name: a.decidedByName,
        }),
      );
    },
    async createPartnerToken(ideaId, expiresAt) {
      const token = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().slice(0, 8);
      const r = must(
        await db
          .from("partner_tokens")
          .insert({ token, idea_id: ideaId, expires_at: expiresAt })
          .select()
          .single(),
      );
      return toToken(r);
    },
    async getPartnerToken(token) {
      const r = must(await db.from("partner_tokens").select("*").eq("token", token).maybeSingle());
      return r ? toToken(r) : null;
    },
    async markTokenUsed(token) {
      must(
        await db
          .from("partner_tokens")
          .update({ used_at: new Date().toISOString() })
          .eq("token", token),
      );
    },

    async listMeetings() {
      return must(await db.from("meetings").select("*").order("starts_at")).map(toMeeting);
    },
    async createMeeting(m) {
      const r = must(
        await db
          .from("meetings")
          .insert({
            title: m.title,
            starts_at: m.startsAt,
            ends_at: m.endsAt,
            location: m.location,
            notes: m.notes,
            idea_ids: m.ideaIds,
            attendee_ids: m.attendeeIds,
            created_by: m.createdBy,
          })
          .select()
          .single(),
      );
      return toMeeting(r);
    },
    async deleteMeeting(id) {
      must(await db.from("meetings").delete().eq("id", id));
    },

    async listNotifications(userId, limit = 20) {
      return must(
        await db
          .from("notifications")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(limit),
      ).map(toNotification);
    },
    async notify(list) {
      if (!list.length) return;
      must(
        await db.from("notifications").insert(
          list.map((n) => ({
            user_id: n.userId,
            type: n.type,
            title: n.title,
            body: n.body,
            idea_code: n.ideaCode,
          })),
        ),
      );
    },
    async markNotificationsRead(userId) {
      must(
        await db
          .from("notifications")
          .update({ read_at: new Date().toISOString() })
          .eq("user_id", userId)
          .is("read_at", null),
      );
    },
  };
}
