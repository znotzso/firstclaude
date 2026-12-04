import { createSeed } from "@/lib/demo/seed";
import type { Idea, IdeaDetail, ReviewCriterion, User } from "@/lib/types";

export const seed = () => createSeed();

export const user = (role: User["role"], id = `u-${role}`): User => ({
  id,
  email: `${id}@test.local`,
  fullName: id,
  avatarUrl: null,
  role,
  title: null,
});

export const criteria: ReviewCriterion[] = [
  { id: "c1", name: "Nhu cầu", description: "", weight: 60, active: true, sortOrder: 1 },
  { id: "c2", name: "Chất lượng", description: "", weight: 40, active: true, sortOrder: 2 },
  { id: "c3", name: "Cũ", description: "", weight: 50, active: false, sortOrder: 3 },
];

export const idea = (over: Partial<Idea> = {}): Idea => ({
  id: "i-1",
  code: "IDEA-001",
  title: "Kubernetes cho DevOps",
  summary: "Khoá học thực chiến Kubernetes cho đội vận hành.",
  objectives: "Triển khai, vận hành và giám sát cụm Kubernetes.",
  segment: "individual",
  categoryId: "c-cloud",
  partnerId: null,
  deliveryMode: "hybrid",
  targetLearners: 40,
  plannedHours: 40,
  status: "draft",
  revisionRequested: false,
  ownerId: "u-proposer",
  kanbanPosition: 0,
  plannedLaunch: null,
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
  submittedAt: null,
  decidedAt: null,
  ...over,
});

/** Builds IdeaDetail objects from the demo seed, the way the repo does. */
export function seedDetails(): IdeaDetail[] {
  const s = seed();
  return s.ideas.map(
    (i) =>
      ({
        idea: i,
        modules: s.modules.filter((m) => m.ideaId === i.id),
        assignments: s.assignments.filter((a) => a.ideaId === i.id),
        reviews: s.reviews.filter((r) => r.ideaId === i.id),
        approvals: s.approvals.filter((a) => a.ideaId === i.id),
        criteria: s.criteria,
        partnerToken: s.tokens.find((t) => t.ideaId === i.id) ?? null,
      }) as unknown as IdeaDetail,
  );
}
