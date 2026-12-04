import type {
  Attachment,
  B2BApproval,
  Category,
  Comment,
  Idea,
  IdeaCard,
  IdeaDetail,
  IdeaFilter,
  IdeaModule,
  IdeaStatus,
  Meeting,
  Notification,
  Partner,
  PartnerToken,
  Review,
  ReviewAssignment,
  ReviewCriterion,
  Role,
  StatusChange,
  User,
} from "../types";

export type IdeaInput = Pick<
  Idea,
  | "title"
  | "summary"
  | "objectives"
  | "segment"
  | "categoryId"
  | "partnerId"
  | "deliveryMode"
  | "targetLearners"
  | "plannedHours"
  | "plannedLaunch"
>;

export type ModuleInput = Pick<
  IdeaModule,
  "title" | "description" | "hours" | "labHours"
>;

export type PartnerInput = Pick<
  Partner,
  "name" | "industry" | "contactName" | "contactEmail" | "notes"
>;

export type MeetingInput = Omit<Meeting, "id">;

export type NotificationInput = Omit<Notification, "id" | "readAt" | "createdAt">;

/**
 * Storage for EduFlow. Two implementations: in-memory demo data and Supabase.
 * Business rules live in lib/workflow.ts and lib/services.ts, not here.
 */
export interface Repo {
  readonly mode: "demo" | "supabase";

  // People
  getUser(id: string): Promise<User | null>;
  listUsers(): Promise<User[]>;
  updateUserRole(id: string, role: Role): Promise<void>;

  // Taxonomy
  listCategories(): Promise<Category[]>;
  saveCategory(c: Omit<Category, "id"> & { id?: string }): Promise<void>;
  listCriteria(): Promise<ReviewCriterion[]>;
  saveCriteria(
    list: Pick<ReviewCriterion, "id" | "weight" | "active">[],
  ): Promise<void>;

  // Partners
  listPartners(): Promise<Partner[]>;
  createPartner(input: PartnerInput): Promise<Partner>;
  updatePartner(id: string, input: PartnerInput): Promise<void>;

  // Ideas
  listIdeaCards(filter: IdeaFilter, viewerId: string): Promise<IdeaCard[]>;
  listIdeas(): Promise<Idea[]>;
  getIdea(id: string): Promise<Idea | null>;
  getIdeaDetail(code: string): Promise<IdeaDetail | null>;
  createIdea(input: IdeaInput, ownerId: string, status: IdeaStatus): Promise<Idea>;
  updateIdea(id: string, patch: Partial<Idea>): Promise<Idea>;
  replaceModules(ideaId: string, modules: ModuleInput[]): Promise<void>;
  findSimilar(
    title: string,
    excludeId?: string,
  ): Promise<Pick<Idea, "code" | "title" | "status">[]>;

  // History
  addHistory(change: Omit<StatusChange, "id" | "createdAt">): Promise<void>;
  listHistory(): Promise<StatusChange[]>;

  // Collaboration
  addComment(ideaId: string, authorId: string, body: string): Promise<Comment>;
  addAttachment(a: Omit<Attachment, "id" | "createdAt">): Promise<Attachment>;
  getAttachment(id: string): Promise<Attachment | null>;
  removeAttachment(id: string): Promise<void>;

  // Reviews
  setAssignments(
    ideaId: string,
    reviewerIds: string[],
    dueAt: string | null,
  ): Promise<void>;
  listAssignmentsFor(reviewerId: string): Promise<ReviewAssignment[]>;
  saveReview(r: Omit<Review, "id" | "submittedAt">): Promise<void>;

  // B2B
  addApproval(a: Omit<B2BApproval, "id" | "decidedAt">): Promise<void>;
  createPartnerToken(ideaId: string, expiresAt: string): Promise<PartnerToken>;
  getPartnerToken(token: string): Promise<PartnerToken | null>;
  markTokenUsed(token: string): Promise<void>;

  // Meetings
  listMeetings(): Promise<Meeting[]>;
  createMeeting(m: MeetingInput): Promise<Meeting>;
  deleteMeeting(id: string): Promise<void>;

  // Notifications
  listNotifications(userId: string, limit?: number): Promise<Notification[]>;
  notify(list: NotificationInput[]): Promise<void>;
  markNotificationsRead(userId: string): Promise<void>;
}
