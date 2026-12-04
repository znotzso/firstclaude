import "server-only";
import { createSeed, type DemoStore } from "../demo/seed";
import { buildCards, titleSimilarity } from "./build";
import type { Repo } from "./types";
import type { Idea } from "../types";

/**
 * In-memory store for demo mode. Kept on globalThis so it survives hot reloads
 * and is shared by every request handled by this server process. Data resets
 * when the server restarts.
 */
const g = globalThis as unknown as { __eduflowDemo?: DemoStore };
function store(): DemoStore {
  g.__eduflowDemo ??= createSeed();
  return g.__eduflowDemo;
}

const now = () => new Date().toISOString();
const uid = (p: string) => `${p}-${crypto.randomUUID().slice(0, 8)}`;
const clone = <T>(v: T): T => structuredClone(v);

export const demoRepo: Repo = {
  mode: "demo",

  async getUser(id) {
    return clone(store().users.find((u) => u.id === id) ?? null);
  },
  async listUsers() {
    return clone(store().users);
  },
  async updateUserRole(id, role) {
    const u = store().users.find((x) => x.id === id);
    if (u) u.role = role;
  },

  async listCategories() {
    return clone(store().categories);
  },
  async saveCategory(c) {
    const s = store();
    if (c.id) {
      const ex = s.categories.find((x) => x.id === c.id);
      if (ex) Object.assign(ex, { name: c.name, tagColor: c.tagColor });
    } else {
      s.categories.push({ id: uid("c"), name: c.name, tagColor: c.tagColor });
    }
  },
  async listCriteria() {
    return clone([...store().criteria].sort((a, b) => a.sortOrder - b.sortOrder));
  },
  async saveCriteria(list) {
    for (const item of list) {
      const c = store().criteria.find((x) => x.id === item.id);
      if (c) Object.assign(c, { weight: item.weight, active: item.active });
    }
  },

  async listPartners() {
    return clone([...store().partners].sort((a, b) => a.name.localeCompare(b.name, "vi")));
  },
  async createPartner(input) {
    const p = { ...input, id: uid("p"), createdAt: now() };
    store().partners.push(p);
    return clone(p);
  },
  async updatePartner(id, input) {
    const p = store().partners.find((x) => x.id === id);
    if (p) Object.assign(p, input);
  },

  async listIdeaCards(filter, viewerId) {
    const s = store();
    return clone(buildCards(s, filter, viewerId));
  },
  async listIdeas() {
    return clone(store().ideas);
  },
  async getIdea(id) {
    return clone(store().ideas.find((i) => i.id === id) ?? null);
  },
  async getIdeaDetail(code) {
    const s = store();
    const idea = s.ideas.find((i) => i.code.toLowerCase() === code.toLowerCase());
    if (!idea) return null;
    const user = (id: string | null) => s.users.find((u) => u.id === id) ?? null;
    const token = s.tokens
      .filter((t) => t.ideaId === idea.id && !t.usedAt)
      .sort((a, b) => b.expiresAt.localeCompare(a.expiresAt))[0];
    return clone({
      idea,
      category: s.categories.find((c) => c.id === idea.categoryId) ?? null,
      partner: s.partners.find((p) => p.id === idea.partnerId) ?? null,
      owner: user(idea.ownerId),
      modules: s.modules
        .filter((m) => m.ideaId === idea.id)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      attachments: s.attachments.filter((a) => a.ideaId === idea.id),
      comments: s.comments
        .filter((c) => c.ideaId === idea.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((c) => ({ ...c, author: user(c.authorId) })),
      history: s.history
        .filter((h) => h.ideaId === idea.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      assignments: s.assignments
        .filter((a) => a.ideaId === idea.id)
        .map((a) => ({ ...a, reviewer: user(a.reviewerId) })),
      reviews: s.reviews
        .filter((r) => r.ideaId === idea.id)
        .map((r) => ({ ...r, reviewer: user(r.reviewerId) })),
      approvals: s.approvals.filter((a) => a.ideaId === idea.id),
      criteria: [...s.criteria].sort((a, b) => a.sortOrder - b.sortOrder),
      partnerToken: token ?? null,
    });
  },
  async createIdea(input, ownerId, status) {
    const s = store();
    s.seq += 1;
    const t = now();
    const idea: Idea = {
      ...input,
      id: uid("i"),
      code: `IDEA-${s.seq}`,
      status,
      revisionRequested: false,
      ownerId,
      kanbanPosition: -s.seq,
      createdAt: t,
      updatedAt: t,
      submittedAt: status === "submitted" ? t : null,
      decidedAt: null,
    };
    s.ideas.push(idea);
    return clone(idea);
  },
  async updateIdea(id, patch) {
    const idea = store().ideas.find((i) => i.id === id);
    if (!idea) throw new Error("Không tìm thấy ý tưởng.");
    Object.assign(idea, patch, { updatedAt: now() });
    return clone(idea);
  },
  async replaceModules(ideaId, modules) {
    const s = store();
    s.modules = s.modules.filter((m) => m.ideaId !== ideaId);
    modules.forEach((m, i) =>
      s.modules.push({ ...m, id: uid("m"), ideaId, sortOrder: i }),
    );
  },
  async findSimilar(title, excludeId) {
    return clone(
      store()
        .ideas.filter((i) => i.id !== excludeId)
        .map((i) => ({ i, score: titleSimilarity(title, i.title) }))
        .filter((x) => x.score >= 0.5)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map(({ i }) => ({ code: i.code, title: i.title, status: i.status })),
    );
  },

  async addHistory(change) {
    store().history.push({ ...change, id: uid("h"), createdAt: now() });
  },
  async listHistory() {
    return clone(store().history);
  },

  async addComment(ideaId, authorId, body) {
    const c = { id: uid("cm"), ideaId, authorId, body, createdAt: now() };
    store().comments.push(c);
    return clone(c);
  },
  async addAttachment(a) {
    const att = { ...a, id: uid("a"), createdAt: now() };
    store().attachments.push(att);
    return clone(att);
  },
  async getAttachment(id) {
    return clone(store().attachments.find((a) => a.id === id) ?? null);
  },
  async removeAttachment(id) {
    const s = store();
    s.attachments = s.attachments.filter((a) => a.id !== id);
  },

  async setAssignments(ideaId, reviewerIds, dueAt) {
    const s = store();
    const existing = s.assignments.filter((a) => a.ideaId === ideaId);
    s.assignments = s.assignments.filter(
      (a) => a.ideaId !== ideaId || reviewerIds.includes(a.reviewerId),
    );
    for (const r of reviewerIds) {
      if (!existing.some((a) => a.reviewerId === r)) {
        s.assignments.push({ ideaId, reviewerId: r, assignedAt: now(), dueAt });
      }
    }
  },
  async listAssignmentsFor(reviewerId) {
    return clone(store().assignments.filter((a) => a.reviewerId === reviewerId));
  },
  async saveReview(r) {
    const s = store();
    s.reviews = s.reviews.filter(
      (x) => !(x.ideaId === r.ideaId && x.reviewerId === r.reviewerId),
    );
    s.reviews.push({ ...r, id: uid("r"), submittedAt: now() });
  },

  async addApproval(a) {
    store().approvals.push({ ...a, id: uid("ap"), decidedAt: now() });
  },
  async createPartnerToken(ideaId, expiresAt) {
    const t = { token: crypto.randomUUID().replaceAll("-", ""), ideaId, expiresAt, usedAt: null };
    store().tokens.push(t);
    return clone(t);
  },
  async getPartnerToken(token) {
    return clone(store().tokens.find((t) => t.token === token) ?? null);
  },
  async markTokenUsed(token) {
    const t = store().tokens.find((x) => x.token === token);
    if (t) t.usedAt = now();
  },

  async listMeetings() {
    return clone([...store().meetings].sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
  },
  async createMeeting(m) {
    const meeting = { ...m, id: uid("mt") };
    store().meetings.push(meeting);
    return clone(meeting);
  },
  async deleteMeeting(id) {
    const s = store();
    s.meetings = s.meetings.filter((m) => m.id !== id);
  },

  async listNotifications(userId, limit = 20) {
    return clone(
      store()
        .notifications.filter((n) => n.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit),
    );
  },
  async notify(list) {
    const t = now();
    for (const n of list) {
      store().notifications.push({ ...n, id: uid("n"), readAt: null, createdAt: t });
    }
  },
  async markNotificationsRead(userId) {
    const t = now();
    for (const n of store().notifications) {
      if (n.userId === userId && !n.readAt) n.readAt = t;
    }
  },
};
