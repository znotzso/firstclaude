export type Role = "admin" | "manager" | "reviewer" | "sales" | "proposer";

export type Segment = "individual" | "enterprise";

export type IdeaStatus =
  | "draft"
  | "submitted"
  | "building"
  | "review"
  | "b2b_pending"
  | "approved"
  | "launched"
  | "rejected"
  | "archived";

export type TagColor = "blue" | "amber" | "violet" | "rose" | "emerald";

export type Recommendation = "approve" | "revise" | "reject";

export type ApprovalKind = "expert" | "business" | "partner";

export type DeliveryMode = "online" | "offline" | "inhouse" | "hybrid";

export interface User {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: Role;
  title: string | null;
}

export interface Category {
  id: string;
  name: string;
  tagColor: TagColor;
}

export interface Partner {
  id: string;
  name: string;
  industry: string | null;
  contactName: string | null;
  contactEmail: string | null;
  notes: string | null;
  createdAt: string;
}

export interface IdeaModule {
  id: string;
  ideaId: string;
  title: string;
  description: string;
  hours: number;
  labHours: number;
  sortOrder: number;
}

export interface Idea {
  id: string;
  code: string;
  title: string;
  summary: string;
  objectives: string;
  segment: Segment;
  categoryId: string;
  partnerId: string | null;
  deliveryMode: DeliveryMode;
  targetLearners: number;
  plannedHours: number;
  status: IdeaStatus;
  revisionRequested: boolean;
  ownerId: string;
  kanbanPosition: number;
  plannedLaunch: string | null;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  decidedAt: string | null;
}

export interface ReviewCriterion {
  id: string;
  name: string;
  description: string;
  weight: number;
  active: boolean;
  sortOrder: number;
}

export interface ReviewAssignment {
  ideaId: string;
  reviewerId: string;
  assignedAt: string;
  dueAt: string | null;
}

export interface Review {
  id: string;
  ideaId: string;
  reviewerId: string;
  recommendation: Recommendation;
  comment: string;
  scores: Record<string, number>;
  submittedAt: string;
}

export interface B2BApproval {
  id: string;
  ideaId: string;
  kind: ApprovalKind;
  decision: "approved" | "changes";
  note: string;
  decidedBy: string | null;
  decidedByName: string;
  decidedAt: string;
}

export interface PartnerToken {
  token: string;
  ideaId: string;
  expiresAt: string;
  usedAt: string | null;
}

export interface StatusChange {
  id: string;
  ideaId: string;
  fromStatus: IdeaStatus | null;
  toStatus: IdeaStatus;
  actorId: string | null;
  actorName: string;
  note: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  ideaId: string;
  authorId: string;
  body: string;
  createdAt: string;
}

export interface Attachment {
  id: string;
  ideaId: string;
  name: string;
  size: number;
  storagePath: string | null;
  uploadedBy: string;
  createdAt: string;
}

export interface Meeting {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  location: string;
  notes: string;
  ideaIds: string[];
  attendeeIds: string[];
  createdBy: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  ideaCode: string | null;
  readAt: string | null;
  createdAt: string;
}

/** Everything a page needs to render one idea. */
export interface IdeaDetail {
  idea: Idea;
  category: Category | null;
  partner: Partner | null;
  owner: User | null;
  modules: IdeaModule[];
  attachments: Attachment[];
  comments: (Comment & { author: User | null })[];
  history: StatusChange[];
  assignments: (ReviewAssignment & { reviewer: User | null })[];
  reviews: (Review & { reviewer: User | null })[];
  approvals: B2BApproval[];
  criteria: ReviewCriterion[];
  partnerToken: PartnerToken | null;
}

/** A card on the Kanban board. */
export interface IdeaCard {
  idea: Idea;
  category: Category | null;
  partnerName: string | null;
  people: Pick<User, "id" | "fullName" | "avatarUrl">[];
  attachmentCount: number;
  commentCount: number;
  progress: number;
}

export interface IdeaFilter {
  segment?: Segment;
  categoryId?: string;
  ownerId?: string;
  q?: string;
  includeClosed?: boolean;
}
