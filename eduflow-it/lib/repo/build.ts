/** Assemble view models from raw rows. Shared by the demo and Supabase repos. */
import { progressOf } from "../workflow";
import type {
  Attachment,
  Category,
  Comment,
  Idea,
  IdeaCard,
  IdeaFilter,
  IdeaModule,
  Partner,
  ReviewAssignment,
  User,
} from "../types";

export interface CardSources {
  ideas: Idea[];
  modules: Pick<IdeaModule, "ideaId" | "hours" | "labHours">[];
  attachments: Pick<Attachment, "ideaId">[];
  comments: Pick<Comment, "ideaId">[];
  assignments: Pick<ReviewAssignment, "ideaId" | "reviewerId">[];
  users: User[];
  categories: Category[];
  partners: Pick<Partner, "id" | "name">[];
}

const CLOSED = new Set(["rejected", "archived"]);

export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

export function filterIdeas(
  ideas: Idea[],
  filter: IdeaFilter,
  viewerId: string,
  partnerName: (id: string | null) => string,
): Idea[] {
  const q = filter.q ? normalize(filter.q.trim()) : "";
  return ideas.filter((i) => {
    if (i.status === "draft" && i.ownerId !== viewerId) return false;
    if (!filter.includeClosed && CLOSED.has(i.status)) return false;
    if (filter.segment && i.segment !== filter.segment) return false;
    if (filter.categoryId && i.categoryId !== filter.categoryId) return false;
    if (filter.ownerId && i.ownerId !== filter.ownerId) return false;
    if (q) {
      const hay = normalize(
        `${i.code} ${i.title} ${i.summary} ${partnerName(i.partnerId)}`,
      );
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function buildCards(
  src: CardSources,
  filter: IdeaFilter,
  viewerId: string,
): IdeaCard[] {
  const partnerName = (id: string | null) =>
    src.partners.find((p) => p.id === id)?.name ?? "";
  const userById = new Map(src.users.map((u) => [u.id, u]));
  return filterIdeas(src.ideas, filter, viewerId, partnerName)
    .sort((a, b) => a.kanbanPosition - b.kanbanPosition)
    .map((idea) => {
      const mods = src.modules.filter((m) => m.ideaId === idea.id);
      const attachmentCount = src.attachments.filter(
        (a) => a.ideaId === idea.id,
      ).length;
      const peopleIds = [
        idea.ownerId,
        ...src.assignments
          .filter((a) => a.ideaId === idea.id)
          .map((a) => a.reviewerId),
      ];
      const people = [...new Set(peopleIds)]
        .map((id) => userById.get(id))
        .filter((u): u is User => Boolean(u))
        .map((u) => ({ id: u.id, fullName: u.fullName, avatarUrl: u.avatarUrl }));
      return {
        idea,
        category: src.categories.find((c) => c.id === idea.categoryId) ?? null,
        partnerName: partnerName(idea.partnerId) || null,
        people,
        attachmentCount,
        commentCount: src.comments.filter((c) => c.ideaId === idea.id).length,
        progress: progressOf({ idea, modules: mods, attachmentCount }),
      };
    });
}

/** Trigram-free similarity for duplicate hints: shared word ratio. */
export function titleSimilarity(a: string, b: string): number {
  const words = (s: string) =>
    new Set(
      normalize(s)
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length > 2),
    );
  const wa = words(a);
  const wb = words(b);
  if (!wa.size || !wb.size) return 0;
  let shared = 0;
  for (const w of wa) if (wb.has(w)) shared++;
  return shared / Math.min(wa.size, wb.size);
}
