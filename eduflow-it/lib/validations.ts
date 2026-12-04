import { z } from "zod";

const text = (min: number, msg: string, max = 2000) =>
  z.string().trim().min(min, msg).max(max, `Tối đa ${max} ký tự.`);

export const moduleSchema = z
  .object({
    title: text(3, "Nhập tên học phần (≥ 3 ký tự).", 200),
    description: z.string().trim().max(1000),
    hours: z.coerce.number().min(0.5, "≥ 0.5 giờ").max(500),
    labHours: z.coerce.number().min(0, "≥ 0").max(500),
  })
  .refine((m) => m.labHours <= m.hours, {
    message: "Giờ lab không vượt quá tổng giờ.",
    path: ["labHours"],
  });

export const ideaSchema = z
  .object({
    segment: z.enum(["individual", "enterprise"]),
    title: text(5, "Tên chương trình cần ít nhất 5 ký tự.", 160),
    summary: text(10, "Mô tả ngắn cần ít nhất 10 ký tự.", 400),
    objectives: z.string().trim().max(4000),
    categoryId: z.string().min(1, "Chọn lĩnh vực công nghệ."),
    partnerId: z.string().optional().nullable(),
    newPartnerName: z.string().trim().max(160).optional(),
    deliveryMode: z.enum(["online", "offline", "inhouse", "hybrid"]),
    targetLearners: z.coerce.number().int().min(0).max(100000),
    plannedHours: z.coerce.number().int().min(0).max(2000),
    plannedLaunch: z.string().optional().nullable(),
    modules: z.array(moduleSchema).max(30),
  })
  .superRefine((v, ctx) => {
    if (v.segment === "enterprise" && !v.partnerId && !v.newPartnerName) {
      ctx.addIssue({
        code: "custom",
        path: ["partnerId"],
        message: "Ý tưởng Doanh nghiệp cần chọn hoặc nhập đối tác.",
      });
    }
  });

export type IdeaFormValues = z.input<typeof ideaSchema>;
export type IdeaFormData = z.output<typeof ideaSchema>;

export const partnerSchema = z.object({
  name: text(2, "Nhập tên doanh nghiệp.", 160),
  industry: z.string().trim().max(120).optional().default(""),
  contactName: z.string().trim().max(120).optional().default(""),
  contactEmail: z
    .string()
    .trim()
    .max(200)
    .optional()
    .default("")
    .refine((v) => !v || z.email().safeParse(v).success, "Email không hợp lệ."),
  notes: z.string().trim().max(2000).optional().default(""),
});

export const meetingSchema = z
  .object({
    title: text(3, "Nhập tiêu đề cuộc họp.", 160),
    startsAt: z.string().min(1, "Chọn thời gian bắt đầu."),
    endsAt: z.string().min(1, "Chọn thời gian kết thúc."),
    location: z.string().trim().max(200).default(""),
    notes: z.string().trim().max(2000).default(""),
    ideaIds: z.array(z.string()).default([]),
    attendeeIds: z.array(z.string()).min(1, "Chọn ít nhất 1 người tham dự."),
  })
  .refine((m) => m.endsAt > m.startsAt, {
    message: "Giờ kết thúc phải sau giờ bắt đầu.",
    path: ["endsAt"],
  });

export const reviewSchema = z.object({
  recommendation: z.enum(["approve", "revise", "reject"]),
  comment: z.string().trim().max(2000),
  scores: z.record(z.string(), z.coerce.number().min(1).max(10)),
});
