/**
 * Sample data for demo mode (no Supabase configured). Content mirrors the
 * Stitch designs; partner companies are fictional.
 */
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

export interface DemoStore {
  users: User[];
  categories: Category[];
  partners: Partner[];
  ideas: Idea[];
  modules: IdeaModule[];
  criteria: ReviewCriterion[];
  assignments: ReviewAssignment[];
  reviews: Review[];
  approvals: B2BApproval[];
  tokens: PartnerToken[];
  history: StatusChange[];
  comments: Comment[];
  attachments: Attachment[];
  meetings: Meeting[];
  notifications: Notification[];
  seq: number;
}

const d = (s: string) => new Date(s).toISOString();

export function createSeed(): DemoStore {
  const users: User[] = [
    { id: "u-tuan", email: "tuan@eduflow.demo", fullName: "Minh Tuấn", avatarUrl: null, role: "manager", title: "Quản lý đào tạo" },
    { id: "u-hoang", email: "hoang@eduflow.demo", fullName: "Quốc Hoàng", avatarUrl: null, role: "reviewer", title: "Trưởng hội đồng thẩm định" },
    { id: "u-linh", email: "linh@eduflow.demo", fullName: "Thảo Linh", avatarUrl: null, role: "proposer", title: "Chuyên gia nội dung" },
    { id: "u-an", email: "an@eduflow.demo", fullName: "Hải An", avatarUrl: null, role: "reviewer", title: "Chuyên gia Cloud" },
    { id: "u-mai", email: "mai@eduflow.demo", fullName: "Ngọc Mai", avatarUrl: null, role: "reviewer", title: "Chuyên gia Bảo mật" },
    { id: "u-khoa", email: "khoa@eduflow.demo", fullName: "Đăng Khoa", avatarUrl: null, role: "sales", title: "Kinh doanh B2B" },
    { id: "u-admin", email: "admin@eduflow.demo", fullName: "Quản trị hệ thống", avatarUrl: null, role: "admin", title: "Quản trị viên" },
  ];

  const categories: Category[] = [
    { id: "c-ai", name: "AI & Data Science", tagColor: "blue" },
    { id: "c-cloud", name: "Cloud & DevOps", tagColor: "amber" },
    { id: "c-sec", name: "Bảo mật & An toàn thông tin", tagColor: "violet" },
    { id: "c-web", name: "Phát triển Web & Mobile", tagColor: "rose" },
    { id: "c-data", name: "Data Engineering", tagColor: "emerald" },
    { id: "c-qa", name: "QA & Automation", tagColor: "rose" },
  ];

  const partners: Partner[] = [
    { id: "p-novapay", name: "NovaPay Tech", industry: "Fintech", contactName: "Lê Thu Hà", contactEmail: "ha.le@novapay.example", notes: "Yêu cầu chuẩn PCI-DSS.", createdAt: d("2026-09-02T03:00:00Z") },
    { id: "p-saomai", name: "Sao Mai Bank", industry: "Ngân hàng", contactName: "Phạm Quang Huy", contactEmail: "huy.pq@saomaibank.example", notes: null, createdAt: d("2026-09-15T03:00:00Z") },
    { id: "p-vietcloud", name: "VietCloud Solutions", industry: "Hạ tầng đám mây", contactName: "Trần Bảo Ngọc", contactEmail: "ngoc.tb@vietcloud.example", notes: null, createdAt: d("2026-08-20T03:00:00Z") },
    { id: "p-lotus", name: "Lotus Retail", industry: "Bán lẻ", contactName: "Đỗ Minh Châu", contactEmail: "chau.dm@lotusretail.example", notes: "Phòng BI 30 người.", createdAt: d("2026-10-01T03:00:00Z") },
    { id: "p-orbit", name: "Orbit Software", industry: "Phần mềm", contactName: "Nguyễn Gia Bảo", contactEmail: "bao.ng@orbit.example", notes: null, createdAt: d("2026-10-10T03:00:00Z") },
  ];

  const criteria: ReviewCriterion[] = [
    { id: "k-market", name: "Nhu cầu thị trường", description: "Mức độ cấp thiết, quy mô học viên tiềm năng.", weight: 25, active: true, sortOrder: 1 },
    { id: "k-quality", name: "Chất lượng đề cương & đầu ra", description: "Năng lực đầu ra rõ ràng, cấu trúc học phần hợp lý.", weight: 25, active: true, sortOrder: 2 },
    { id: "k-lab", name: "Tỷ lệ thực hành", description: "Lab thực tế chiếm tối thiểu 60% thời lượng.", weight: 20, active: true, sortOrder: 3 },
    { id: "k-feasible", name: "Khả thi giảng viên / nguồn lực", description: "Có giảng viên, hạ tầng lab sẵn sàng.", weight: 15, active: true, sortOrder: 4 },
    { id: "k-business", name: "Hiệu quả kinh doanh", description: "Doanh thu kỳ vọng, khả năng tái sử dụng.", weight: 15, active: true, sortOrder: 5 },
  ];

  let n = 0;
  const id = (p: string) => `${p}-${++n}`;

  const ideas: Idea[] = [];
  const modules: IdeaModule[] = [];
  const history: StatusChange[] = [];
  const attachments: Attachment[] = [];
  const comments: Comment[] = [];

  type Seed = Omit<Idea, "id" | "kanbanPosition" | "revisionRequested" | "updatedAt" | "deliveryMode" | "plannedLaunch" | "decidedAt" | "submittedAt"> &
    Partial<Pick<Idea, "deliveryMode" | "plannedLaunch" | "decidedAt" | "submittedAt" | "revisionRequested">> & {
      key: string;
      mods?: [string, string, number, number][];
      files?: number;
      chats?: string[];
      path?: [Idea["status"], string, string][];
    };

  const seeds: Seed[] = [
    {
      key: "genai", code: "IDEA-198", title: "GenAI & RAG Tài chính", summary: "Đào tạo ứng dụng LLM nội bộ, tự động hóa phân tích báo cáo.",
      objectives: "Học viên xây dựng được pipeline RAG trên dữ liệu báo cáo tài chính nội bộ, đánh giá chất lượng câu trả lời và triển khai an toàn.",
      segment: "enterprise", categoryId: "c-ai", partnerId: "p-saomai", targetLearners: 120, plannedHours: 32, status: "submitted", ownerId: "u-linh",
      createdAt: d("2026-11-26T02:00:00Z"), mods: [["Nền tảng LLM & Prompt Engineering", "Tokenization, prompt patterns, đánh giá đầu ra.", 8, 5]],
      files: 2, chats: ["Đối tác muốn ưu tiên dữ liệu báo cáo quý.", "Cần thêm học phần về bảo mật dữ liệu."],
      path: [["submitted", "u-linh", "2026-11-27T02:00:00Z"]],
    },
    {
      key: "flutter", code: "IDEA-199", title: "Flutter Thực Chiến", summary: "Lộ trình 10 tuần từ cơ bản đến phát hành ứng dụng thương mại.",
      objectives: "Học viên tự xây dựng và phát hành một ứng dụng Flutter lên store, nắm state management và CI/CD cho mobile.",
      segment: "individual", categoryId: "c-web", partnerId: null, targetLearners: 80, plannedHours: 60, status: "submitted", ownerId: "u-linh",
      createdAt: d("2026-11-28T02:00:00Z"), mods: [["Dart & Widget cơ bản", "Cú pháp Dart, layout, widget tree.", 10, 7], ["State management", "Provider, Riverpod, Bloc.", 12, 8]],
      files: 1, chats: ["Có thể ghép với khóa UI/UX?"], path: [["submitted", "u-linh", "2026-11-29T02:00:00Z"]],
    },
    {
      key: "k8s", code: "IDEA-200", title: "Kubernetes GitOps", summary: "Triển khai hạ tầng tự động cho đội ngũ vận hành phần mềm.",
      objectives: "Đội vận hành triển khai được cụm Kubernetes theo GitOps với Argo CD, quản lý môi trường và rollback an toàn.",
      segment: "enterprise", categoryId: "c-cloud", partnerId: "p-orbit", targetLearners: 25, plannedHours: 24, status: "submitted", ownerId: "u-tuan",
      createdAt: d("2026-11-30T02:00:00Z"), mods: [["Kubernetes core", "Pod, Deployment, Service, Ingress.", 8, 5], ["GitOps với Argo CD", "Đồng bộ manifest, chiến lược release.", 8, 6]],
      files: 2, path: [["submitted", "u-tuan", "2026-12-01T02:00:00Z"]],
    },
    {
      key: "spark", code: "IDEA-201", title: "Lakehouse với Apache Spark", summary: "Xây dựng pipeline dữ liệu lớn cho học viên kỹ sư dữ liệu.",
      objectives: "",
      segment: "individual", categoryId: "c-data", partnerId: null, targetLearners: 60, plannedHours: 40, status: "building", ownerId: "u-linh",
      createdAt: d("2026-11-10T02:00:00Z"), mods: [["Spark SQL & DataFrame", "Xử lý dữ liệu phân tán.", 10, 5]],
      files: 0, chats: ["Cần bổ sung mục tiêu đầu ra."],
      path: [["submitted", "u-linh", "2026-11-11T02:00:00Z"], ["building", "u-tuan", "2026-11-13T02:00:00Z"]],
    },
    {
      key: "nextjs", code: "IDEA-202", title: "Next.js & TypeScript Pro", summary: "Thực hành kiến trúc App Router và tối ưu hiệu năng web.",
      objectives: "Học viên xây dựng ứng dụng full-stack với Next.js App Router, Server Actions, caching và đo hiệu năng Core Web Vitals.",
      segment: "individual", categoryId: "c-web", partnerId: null, targetLearners: 100, plannedHours: 36, status: "building", ownerId: "u-linh",
      createdAt: d("2026-11-12T02:00:00Z"), mods: [["App Router & Server Components", "Layout, streaming, Suspense.", 10, 6], ["Data & Caching", "Server Actions, cache, revalidate.", 10, 5]],
      files: 1, chats: ["Tỷ lệ lab đang dưới 60%, cần thêm bài thực hành."],
      path: [["submitted", "u-linh", "2026-11-13T02:00:00Z"], ["building", "u-tuan", "2026-11-14T02:00:00Z"]],
    },
    {
      key: "zt", code: "IDEA-204", title: "Chương trình Cloud Security & Zero Trust cho Khối Fintech",
      summary: "Gói đào tạo chuyên sâu thiết kế riêng theo yêu cầu bảo mật hạ tầng đám mây và chuẩn kiểm toán PCI-DSS dành cho 45 kỹ sư hệ thống của đối tác.",
      objectives: "Kỹ sư hệ thống thiết kế được kiến trúc Zero Trust, bảo mật Kubernetes, giám sát sự cố và xuất báo cáo tuân thủ PCI-DSS tự động.",
      segment: "enterprise", categoryId: "c-sec", partnerId: "p-novapay", targetLearners: 45, plannedHours: 24, status: "b2b_pending", ownerId: "u-tuan",
      deliveryMode: "inhouse", plannedLaunch: d("2027-01-12T02:00:00Z"), createdAt: d("2026-11-03T02:00:00Z"),
      mods: [
        ["Kiến trúc Zero Trust & Quản lý định danh IAM", "Thiết kế phân quyền tối thiểu, xác thực đa lớp và bảo vệ API nội bộ.", 6, 4],
        ["Bảo mật Kubernetes & Container Runtime", "Quét lỗ hổng image, Network Policy và kiểm soát bí mật với Vault.", 8, 5],
        ["Giám sát sự cố & Tuân thủ PCI-DSS", "Diễn tập ứng phó tấn công giả lập và xuất báo cáo kiểm toán tự động.", 6, 4],
        ["Capstone: Đánh giá bảo mật hạ tầng thực tế", "Nhóm học viên đánh giá và đề xuất khắc phục trên môi trường lab của đối tác.", 4, 4],
      ],
      files: 3, chats: ["Đối tác đề nghị tổ chức vào tháng 1/2027.", "Lab Vault cần cấp thêm tài khoản cloud."],
      path: [["submitted", "u-tuan", "2026-11-04T02:00:00Z"], ["building", "u-tuan", "2026-11-05T02:00:00Z"], ["review", "u-tuan", "2026-11-20T02:00:00Z"], ["b2b_pending", "u-tuan", "2026-12-03T07:20:00Z"]],
    },
    {
      key: "aws", code: "IDEA-195", title: "AWS Solutions Architect B2B", summary: "Chờ giám đốc đào tạo đối tác xác nhận đề cương 3 ngày.",
      objectives: "Kỹ sư thiết kế được kiến trúc AWS đa vùng, tối ưu chi phí và sẵn sàng thi chứng chỉ Solutions Architect Associate.",
      segment: "enterprise", categoryId: "c-cloud", partnerId: "p-vietcloud", targetLearners: 60, plannedHours: 24, status: "b2b_pending", ownerId: "u-tuan",
      deliveryMode: "hybrid", createdAt: d("2026-10-20T02:00:00Z"),
      mods: [["Thiết kế kiến trúc đa vùng", "VPC, HA, DR.", 8, 5], ["Tối ưu chi phí & bảo mật", "IAM, KMS, Cost Explorer.", 8, 5], ["Lab tổng hợp", "Dựng hệ thống 3 lớp.", 8, 8]],
      files: 2, path: [["submitted", "u-tuan", "2026-10-21T02:00:00Z"], ["building", "u-tuan", "2026-10-22T02:00:00Z"], ["review", "u-tuan", "2026-11-05T02:00:00Z"], ["b2b_pending", "u-tuan", "2026-11-12T02:00:00Z"]],
    },
    {
      key: "python", code: "IDEA-196", title: "Python Data Analytics Cấp tốc", summary: "Bộ bài tập thực tế trên dữ liệu bán lẻ cho phòng BI.",
      objectives: "Nhân sự BI tự động hóa báo cáo bán hàng bằng pandas, trực quan hóa và chia sẻ dashboard nội bộ.",
      segment: "enterprise", categoryId: "c-ai", partnerId: "p-lotus", targetLearners: 30, plannedHours: 20, status: "review", ownerId: "u-linh",
      createdAt: d("2026-11-05T02:00:00Z"), mods: [["pandas cho báo cáo", "Làm sạch, tổng hợp dữ liệu bán lẻ.", 10, 7], ["Trực quan hóa & dashboard", "Plotly, Streamlit.", 10, 6]],
      files: 1, path: [["submitted", "u-linh", "2026-11-06T02:00:00Z"], ["building", "u-tuan", "2026-11-07T02:00:00Z"], ["review", "u-linh", "2026-11-25T02:00:00Z"]],
    },
    {
      key: "playwright", code: "IDEA-197", title: "Playwright E2E Testing", summary: "Chuẩn hóa kiểm thử tự động cho team QA doanh nghiệp.",
      objectives: "Đội QA xây dựng bộ kiểm thử E2E với Playwright, tích hợp CI và báo cáo lỗi trực quan.",
      segment: "enterprise", categoryId: "c-qa", partnerId: "p-orbit", targetLearners: 20, plannedHours: 16, status: "review", ownerId: "u-linh",
      createdAt: d("2026-11-08T02:00:00Z"), mods: [["Playwright cơ bản", "Locator, assertion, fixture.", 8, 6], ["CI & báo cáo", "GitHub Actions, trace viewer.", 8, 5]],
      files: 1, path: [["submitted", "u-linh", "2026-11-09T02:00:00Z"], ["building", "u-tuan", "2026-11-10T02:00:00Z"], ["review", "u-linh", "2026-11-28T02:00:00Z"]],
    },
    {
      key: "devsecops", code: "IDEA-190", title: "DevSecOps Foundation", summary: "Tích hợp bảo mật vào pipeline CI/CD cho lập trình viên.",
      objectives: "Học viên tích hợp SAST, DAST và quét dependency vào pipeline, xử lý lỗ hổng theo mức độ ưu tiên.",
      segment: "individual", categoryId: "c-sec", partnerId: null, targetLearners: 90, plannedHours: 28, status: "approved", ownerId: "u-linh",
      createdAt: d("2026-10-01T02:00:00Z"), decidedAt: d("2026-10-24T02:00:00Z"),
      mods: [["Bảo mật trong CI/CD", "SAST, DAST, SCA.", 14, 9], ["Xử lý lỗ hổng", "Triage, khắc phục.", 14, 9]],
      files: 2, path: [["submitted", "u-linh", "2026-10-02T02:00:00Z"], ["building", "u-tuan", "2026-10-03T02:00:00Z"], ["review", "u-linh", "2026-10-20T02:00:00Z"], ["approved", "u-tuan", "2026-10-24T02:00:00Z"]],
    },
    {
      key: "docker", code: "IDEA-185", title: "Docker cho người mới", summary: "Container hóa ứng dụng web trong 4 tuần.",
      objectives: "Học viên đóng gói, chạy và tối ưu image Docker cho ứng dụng web, dùng Docker Compose cho môi trường dev.",
      segment: "individual", categoryId: "c-cloud", partnerId: null, targetLearners: 150, plannedHours: 20, status: "launched", ownerId: "u-linh",
      createdAt: d("2026-09-01T02:00:00Z"), decidedAt: d("2026-09-20T02:00:00Z"),
      mods: [["Docker cơ bản", "Image, container, volume.", 10, 7], ["Compose & tối ưu", "Multi-stage build.", 10, 7]],
      files: 1, path: [["submitted", "u-linh", "2026-09-02T02:00:00Z"], ["building", "u-tuan", "2026-09-03T02:00:00Z"], ["review", "u-linh", "2026-09-15T02:00:00Z"], ["approved", "u-tuan", "2026-09-20T02:00:00Z"], ["launched", "u-tuan", "2026-10-05T02:00:00Z"]],
    },
    {
      key: "aiops", code: "IDEA-192", title: "AIOps cho vận hành ngân hàng", summary: "Phát hiện bất thường hệ thống bằng machine learning.",
      objectives: "Đội vận hành xây dựng mô hình phát hiện bất thường trên log và metric, cảnh báo sớm sự cố.",
      segment: "enterprise", categoryId: "c-ai", partnerId: "p-saomai", targetLearners: 40, plannedHours: 24, status: "approved", ownerId: "u-tuan",
      createdAt: d("2026-10-05T02:00:00Z"), decidedAt: d("2026-11-02T02:00:00Z"), deliveryMode: "inhouse",
      mods: [["Dữ liệu vận hành", "Log, metric, trace.", 8, 5], ["Mô hình phát hiện bất thường", "Isolation Forest, Prophet.", 16, 10]],
      files: 2, path: [["submitted", "u-tuan", "2026-10-06T02:00:00Z"], ["building", "u-tuan", "2026-10-07T02:00:00Z"], ["review", "u-tuan", "2026-10-22T02:00:00Z"], ["b2b_pending", "u-tuan", "2026-10-27T02:00:00Z"], ["approved", "u-khoa", "2026-11-02T02:00:00Z"]],
    },
    {
      key: "blockchain", code: "IDEA-180", title: "Blockchain cơ bản", summary: "Giới thiệu hợp đồng thông minh cho lập trình viên.",
      objectives: "Học viên viết và triển khai hợp đồng thông minh đơn giản.",
      segment: "individual", categoryId: "c-web", partnerId: null, targetLearners: 40, plannedHours: 16, status: "rejected", ownerId: "u-linh",
      createdAt: d("2026-09-10T02:00:00Z"), decidedAt: d("2026-09-18T02:00:00Z"),
      mods: [["Solidity cơ bản", "Kiểu dữ liệu, hàm.", 16, 8]],
      path: [["submitted", "u-linh", "2026-09-11T02:00:00Z"], ["rejected", "u-tuan", "2026-09-18T02:00:00Z"]],
    },
    {
      key: "rust", code: "IDEA-206", title: "Rust cho hệ thống nhúng", summary: "Lập trình an toàn bộ nhớ trên vi điều khiển.",
      objectives: "", segment: "individual", categoryId: "c-web", partnerId: null, targetLearners: 30, plannedHours: 30, status: "draft", ownerId: "u-linh",
      createdAt: d("2026-12-02T02:00:00Z"),
    },
  ];

  const byKey: Record<string, Idea> = {};
  const userName = (uid: string) => users.find((u) => u.id === uid)?.fullName ?? "";

  seeds.forEach((s, i) => {
    const ideaId = `i-${s.key}`;
    const path = s.path ?? [];
    const idea: Idea = {
      id: ideaId,
      code: s.code,
      title: s.title,
      summary: s.summary,
      objectives: s.objectives,
      segment: s.segment,
      categoryId: s.categoryId,
      partnerId: s.partnerId,
      deliveryMode: s.deliveryMode ?? (s.segment === "enterprise" ? "inhouse" : "online"),
      targetLearners: s.targetLearners,
      plannedHours: s.plannedHours,
      status: s.status,
      revisionRequested: false,
      ownerId: s.ownerId,
      kanbanPosition: i,
      plannedLaunch: s.plannedLaunch ?? null,
      createdAt: s.createdAt,
      updatedAt: path.at(-1)?.[2] ? d(path.at(-1)![2]) : s.createdAt,
      submittedAt: path[0] ? d(path[0][2]) : null,
      decidedAt: s.decidedAt ?? null,
    };
    ideas.push(idea);
    byKey[s.key] = idea;

    (s.mods ?? []).forEach(([title, description, hours, lab], j) =>
      modules.push({ id: id("m"), ideaId, title, description, hours, labHours: lab, sortOrder: j }),
    );

    let prev: Idea["status"] | null = "draft";
    for (const [to, actor, at] of path) {
      history.push({ id: id("h"), ideaId, fromStatus: prev, toStatus: to, actorId: actor, actorName: userName(actor), note: "", createdAt: d(at) });
      prev = to;
    }

    const fileNames = ["Yeu-cau-ha-tang-doi-tac.pdf", "De-cuong-chi-tiet.docx", "Bang-bai-lab.xlsx"];
    for (let f = 0; f < (s.files ?? 0); f++) {
      attachments.push({ id: id("a"), ideaId, name: fileNames[f % 3], size: 180_000 + f * 95_000, storagePath: null, uploadedBy: s.ownerId, createdAt: s.createdAt });
    }
    (s.chats ?? []).forEach((body, j) =>
      comments.push({ id: id("cm"), ideaId, authorId: j % 2 ? "u-hoang" : "u-tuan", body, createdAt: d(new Date(new Date(s.createdAt).getTime() + (j + 1) * 36e5 * 20).toISOString()) }),
    );
  });

  // Reviews
  const assignments: ReviewAssignment[] = [];
  const reviews: Review[] = [];
  const score = (m: number, q: number, l: number, f: number, b: number) => ({ "k-market": m, "k-quality": q, "k-lab": l, "k-feasible": f, "k-business": b });
  const review = (ideaKey: string, reviewer: string, rec: Review["recommendation"], scores: Record<string, number>, comment: string, at: string) => {
    reviews.push({ id: id("r"), ideaId: byKey[ideaKey].id, reviewerId: reviewer, recommendation: rec, scores, comment, submittedAt: d(at) });
  };
  const assign = (ideaKey: string, reviewers: string[], at: string) =>
    reviewers.forEach((r) => assignments.push({ ideaId: byKey[ideaKey].id, reviewerId: r, assignedAt: d(at), dueAt: d(new Date(new Date(at).getTime() + 7 * 864e5).toISOString()) }));

  assign("zt", ["u-hoang", "u-an", "u-mai"], "2026-11-20T03:00:00Z");
  review("zt", "u-hoang", "approve", score(9, 9.5, 9, 9, 9.5), "Đề cương bám sát yêu cầu kiểm toán, lab thực tế tốt.", "2026-12-03T07:20:00Z");
  review("zt", "u-an", "approve", score(9, 9, 9.5, 9, 9), "Phần Kubernetes rất sát nhu cầu vận hành.", "2026-12-01T04:00:00Z");
  review("zt", "u-mai", "approve", score(9.5, 9, 9, 9.5, 9), "Đồng ý, đề nghị bổ sung kịch bản tấn công nội bộ.", "2026-12-02T04:00:00Z");

  assign("aws", ["u-hoang", "u-an", "u-mai"], "2026-11-05T03:00:00Z");
  review("aws", "u-hoang", "approve", score(9, 8.5, 9, 8.5, 9), "Tốt.", "2026-11-09T03:00:00Z");
  review("aws", "u-an", "approve", score(9, 9, 9, 8, 9), "Lab tổng hợp hợp lý.", "2026-11-10T03:00:00Z");
  review("aws", "u-mai", "approve", score(8.5, 8.5, 8.5, 8.5, 9), "Đồng ý.", "2026-11-11T03:00:00Z");

  assign("python", ["u-hoang", "u-an", "u-mai"], "2026-11-25T03:00:00Z");
  review("python", "u-hoang", "approve", score(8, 8, 8.5, 8, 7.5), "Bài tập sát nghiệp vụ bán lẻ.", "2026-11-28T03:00:00Z");
  review("python", "u-an", "revise", score(7, 6.5, 8, 7, 7), "Cần làm rõ năng lực đầu ra học phần 2.", "2026-11-29T03:00:00Z");

  assign("playwright", ["u-hoang", "u-mai"], "2026-11-28T03:00:00Z");

  assign("devsecops", ["u-hoang", "u-mai"], "2026-10-20T03:00:00Z");
  review("devsecops", "u-hoang", "approve", score(8.5, 8.5, 9, 8, 8), "Đạt.", "2026-10-22T03:00:00Z");
  review("devsecops", "u-mai", "approve", score(9, 8.5, 9, 8.5, 8), "Đạt.", "2026-10-23T03:00:00Z");

  assign("docker", ["u-an", "u-hoang"], "2026-09-15T03:00:00Z");
  review("docker", "u-an", "approve", score(9, 8, 9, 9, 8.5), "Đạt.", "2026-09-17T03:00:00Z");
  review("docker", "u-hoang", "approve", score(8.5, 8, 8.5, 9, 8.5), "Đạt.", "2026-09-18T03:00:00Z");

  assign("aiops", ["u-hoang", "u-an", "u-mai"], "2026-10-22T03:00:00Z");
  review("aiops", "u-hoang", "approve", score(8.5, 8, 8, 8, 9), "Đạt.", "2026-10-24T03:00:00Z");
  review("aiops", "u-an", "approve", score(8, 8.5, 8, 8, 8.5), "Đạt.", "2026-10-25T03:00:00Z");
  review("aiops", "u-mai", "approve", score(8, 8, 8.5, 7.5, 8.5), "Đạt.", "2026-10-26T03:00:00Z");

  const approvals: B2BApproval[] = [
    { id: id("ap"), ideaId: byKey.zt.id, kind: "business", decision: "approved", note: "Đã chốt ngân sách với đối tác.", decidedBy: "u-khoa", decidedByName: "Đăng Khoa", decidedAt: d("2026-12-03T09:00:00Z") },
    { id: id("ap"), ideaId: byKey.aws.id, kind: "expert", decision: "approved", note: "", decidedBy: "u-tuan", decidedByName: "Minh Tuấn", decidedAt: d("2026-11-13T03:00:00Z") },
    { id: id("ap"), ideaId: byKey.aws.id, kind: "business", decision: "approved", note: "", decidedBy: "u-khoa", decidedByName: "Đăng Khoa", decidedAt: d("2026-11-14T03:00:00Z") },
    { id: id("ap"), ideaId: byKey.aiops.id, kind: "expert", decision: "approved", note: "", decidedBy: "u-tuan", decidedByName: "Minh Tuấn", decidedAt: d("2026-10-28T03:00:00Z") },
    { id: id("ap"), ideaId: byKey.aiops.id, kind: "business", decision: "approved", note: "", decidedBy: "u-khoa", decidedByName: "Đăng Khoa", decidedAt: d("2026-10-30T03:00:00Z") },
    { id: id("ap"), ideaId: byKey.aiops.id, kind: "partner", decision: "approved", note: "Đối tác xác nhận qua link.", decidedBy: null, decidedByName: "Phạm Quang Huy (Sao Mai Bank)", decidedAt: d("2026-11-02T02:00:00Z") },
  ];

  const meetings: Meeting[] = [
    {
      id: "mt-1", title: "Hội đồng thẩm định: Phản hồi hồ sơ B2B", startsAt: d("2026-12-04T02:00:00Z"), endsAt: d("2026-12-04T04:00:00Z"),
      location: "Phòng họp Lotus, tầng 5", notes: "Chốt phản hồi cho các hồ sơ B2B đang chờ.",
      ideaIds: [byKey.zt.id, byKey.aws.id, byKey.python.id], attendeeIds: ["u-tuan", "u-hoang", "u-an", "u-mai", "u-khoa"], createdBy: "u-tuan",
    },
    {
      id: "mt-2", title: "Sơ duyệt ý tưởng mới tháng 12", startsAt: d("2026-12-11T07:00:00Z"), endsAt: d("2026-12-11T08:30:00Z"),
      location: "Google Meet", notes: "", ideaIds: [byKey.genai.id, byKey.flutter.id, byKey.k8s.id], attendeeIds: ["u-tuan", "u-linh", "u-hoang"], createdBy: "u-tuan",
    },
  ];

  const notifications: Notification[] = [
    { id: id("n"), userId: "u-tuan", type: "review_submitted", title: "Đủ phiếu thẩm định", body: "IDEA-204 đã có 3/3 chuyên gia chấm điểm.", ideaCode: "IDEA-204", readAt: null, createdAt: d("2026-12-03T07:20:00Z") },
    { id: id("n"), userId: "u-tuan", type: "submitted", title: "Ý tưởng mới", body: "Kubernetes GitOps vừa được đề xuất.", ideaCode: "IDEA-200", readAt: null, createdAt: d("2026-12-01T02:00:00Z") },
    { id: id("n"), userId: "u-hoang", type: "assigned", title: "Bạn được phân công thẩm định", body: "Playwright E2E Testing cần chấm điểm.", ideaCode: "IDEA-197", readAt: null, createdAt: d("2026-11-28T03:00:00Z") },
    { id: id("n"), userId: "u-mai", type: "assigned", title: "Bạn được phân công thẩm định", body: "Python Data Analytics Cấp tốc cần chấm điểm.", ideaCode: "IDEA-196", readAt: null, createdAt: d("2026-11-25T03:00:00Z") },
    { id: id("n"), userId: "u-khoa", type: "b2b_pending", title: "Chờ xác nhận đối tác", body: "AWS Solutions Architect B2B cần đối tác xác nhận.", ideaCode: "IDEA-195", readAt: null, createdAt: d("2026-11-14T03:00:00Z") },
    { id: id("n"), userId: "u-linh", type: "comment", title: "Bình luận mới", body: "Minh Tuấn: Cần bổ sung mục tiêu đầu ra.", ideaCode: "IDEA-201", readAt: null, createdAt: d("2026-11-14T06:00:00Z") },
  ];

  return {
    users, categories, partners, ideas, modules, criteria, assignments, reviews, approvals,
    tokens: [], history, comments, attachments, meetings, notifications, seq: 206,
  };
}
