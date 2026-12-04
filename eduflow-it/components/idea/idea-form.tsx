"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Controller, useFieldArray, useForm, useWatch, type Resolver } from "react-hook-form";
import { toast } from "sonner";
import {
  checkSimilarAction,
  createIdeaAction,
  updateIdeaAction,
} from "@/app/actions/ideas";
import { Panel, ProgressBar, StatusTag } from "@/components/ds";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Category, Idea, IdeaStatus, Partner } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ideaSchema, type IdeaFormValues } from "@/lib/validations";
import {
  DELIVERY_LABELS,
  labRatio,
  MIN_LAB_RATIO,
  readinessChecks,
  totalHours,
} from "@/lib/workflow";

const DRAFT_KEY = "eduflow:new-idea-draft";
const NEW_PARTNER = "__new__";

const EMPTY: IdeaFormValues = {
  segment: "enterprise",
  title: "",
  summary: "",
  objectives: "",
  categoryId: "",
  partnerId: null,
  newPartnerName: "",
  deliveryMode: "inhouse",
  targetLearners: 30,
  plannedHours: 24,
  plannedLaunch: "",
  modules: [],
};

function FieldLabel({ htmlFor, children, hint }: { htmlFor?: string; children: React.ReactNode; hint?: string }) {
  return (
    <label htmlFor={htmlFor} className="flex items-baseline justify-between gap-2 text-label-md">
      <span>{children}</span>
      {hint && <span className="text-body-sm font-normal text-on-surface-variant">{hint}</span>}
    </label>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-body-sm text-error">
      {message}
    </p>
  );
}

export function IdeaForm({
  categories,
  partners,
  initial,
  idea,
}: {
  categories: Category[];
  partners: Partner[];
  initial?: IdeaFormValues;
  idea?: Pick<Idea, "id" | "code" | "status">;
}) {
  const router = useRouter();
  const editing = Boolean(idea);
  const [pending, startTransition] = useTransition();
  const [intent, setIntent] = useState<"draft" | "submit" | "save">("save");

  const form = useForm<IdeaFormValues>({
    resolver: zodResolver(ideaSchema) as Resolver<IdeaFormValues>,
    defaultValues: initial ?? EMPTY,
    mode: "onTouched",
  });
  const { register, control, handleSubmit, setValue, reset, formState } = form;
  const errors = formState.errors;
  const modules = useFieldArray({ control, name: "modules" });
  const values = useWatch({ control }) as IdeaFormValues;
  const enterprise = values.segment === "enterprise";

  /* Restore an unsent draft from this browser (new ideas only). */
  const restored = useRef(false);
  useEffect(() => {
    if (editing || restored.current) return;
    restored.current = true;
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw) as IdeaFormValues;
      if (saved.title || saved.summary) {
        reset({ ...EMPTY, ...saved });
        toast.info("Đã khôi phục bản nháp chưa gửi.", {
          action: {
            label: "Bỏ nháp",
            onClick: () => {
              localStorage.removeItem(DRAFT_KEY);
              reset(EMPTY);
            },
          },
        });
      }
    } catch {
      localStorage.removeItem(DRAFT_KEY);
    }
  }, [editing, reset]);

  /* Autosave locally while typing. */
  useEffect(() => {
    if (editing) return;
    const t = setTimeout(() => localStorage.setItem(DRAFT_KEY, JSON.stringify(values)), 600);
    return () => clearTimeout(t);
  }, [values, editing]);

  /* Duplicate hints. */
  const [found, setSimilar] = useState<{ code: string; title: string; status: IdeaStatus }[]>([]);
  const titleLongEnough = (values.title ?? "").trim().length >= 5;
  const similar = titleLongEnough ? found : [];
  useEffect(() => {
    const title = values.title ?? "";
    if (title.trim().length < 5) return;
    const t = setTimeout(async () => {
      const found = await checkSimilarAction(title, idea?.id);
      setSimilar(found.filter((f) => f.code !== idea?.code));
    }, 500);
    return () => clearTimeout(t);
  }, [values.title, idea?.id, idea?.code]);

  const mods = useMemo(
    () => (values.modules ?? []).map((m) => ({ hours: Number(m.hours) || 0, labHours: Number(m.labHours) || 0 })),
    [values.modules],
  );
  const total = totalHours(mods);
  const ratio = labRatio(mods);
  const checks = readinessChecks({
    idea: {
      title: values.title ?? "",
      summary: values.summary ?? "",
      objectives: values.objectives ?? "",
      categoryId: values.categoryId ?? "",
      segment: values.segment ?? "individual",
      partnerId: enterprise && (values.partnerId || values.newPartnerName) ? "x" : null,
    },
    modules: mods,
    attachmentCount: enterprise ? 0 : 1, // files are added on the idea page
  }).filter((c) => c.key !== "attachments");

  const onSubmit = (data: IdeaFormValues) =>
    startTransition(async () => {
      const payload = {
        ...data,
        partnerId: data.partnerId === NEW_PARTNER ? null : data.partnerId,
      };
      const res = editing
        ? await updateIdeaAction(idea!.id, payload)
        : await createIdeaAction(payload, intent === "submit");
      if (!res.ok) {
        toast.error("Chưa lưu được", { description: res.error });
        return;
      }
      if (!editing) localStorage.removeItem(DRAFT_KEY);
      toast.success(
        editing ? "Đã lưu thay đổi." : intent === "submit" ? "Đã gửi đề xuất để sơ duyệt." : "Đã lưu nháp.",
      );
      router.push(`/ideas/${res.data.code}`);
    });

  const partnerValue = values.partnerId ?? (values.newPartnerName ? NEW_PARTNER : "");

  return (
    <div className="grid grid-cols-1 items-start gap-gutter-lg xl:grid-cols-12">
      <form
        onSubmit={handleSubmit(onSubmit, () => toast.error("Vui lòng kiểm tra lại các trường được đánh dấu."))}
        className="flex flex-col gap-gutter-lg rounded-xl bg-surface-container-lowest p-gutter-lg shadow-sm xl:col-span-8"
        noValidate
      >
        <div className="flex items-center justify-between gap-gutter-md border-b border-surface-container-high pb-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg">
              {editing ? `Chỉnh sửa ${idea!.code}` : "Đề xuất ý tưởng chương trình mới"}
            </h1>
            <p className="text-body-md text-on-surface-variant">
              Điền thông tin cốt lõi để hệ thống phân luồng thẩm định phù hợp.
            </p>
          </div>
          <Link href={editing ? `/ideas/${idea!.code}` : "/ideas"} className="text-label-md text-on-surface-variant hover:text-on-surface">
            Hủy bỏ
          </Link>
        </div>

        {/* Segment */}
        <fieldset className="flex flex-col gap-gutter-xs">
          <legend className="mb-gutter-xs text-label-md">Phân khúc đối tượng đào tạo</legend>
          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            {(
              [
                ["individual", "Cá nhân (B2C)", "Khóa học đại chúng, tự học hoặc bootcamp."],
                ["enterprise", "Doanh nghiệp (B2B)", "Kích hoạt luồng duyệt riêng theo đối tác."],
              ] as const
            ).map(([value, title, desc]) => {
              const checked = values.segment === value;
              return (
                <label
                  key={value}
                  className={cn(
                    "flex cursor-pointer items-center gap-gutter-md rounded-md p-gutter-md transition-colors duration-state-change",
                    checked
                      ? value === "enterprise"
                        ? "border-2 border-warning bg-tag-amber"
                        : "border-2 border-on-tag-blue bg-tag-blue"
                      : "border border-outline-variant bg-surface-container-low hover:bg-surface-container",
                  )}
                >
                  <input
                    type="radio"
                    value={value}
                    {...register("segment", {
                      onChange: (e) => {
                        if (e.target.value === "enterprise") setValue("deliveryMode", "inhouse");
                        else setValue("deliveryMode", "online");
                      },
                    })}
                    className="size-4 accent-primary"
                  />
                  <span>
                    <span className="block text-title-sm">{title}</span>
                    <span className={cn("block text-body-sm", checked && value === "enterprise" ? "text-on-tag-amber" : "text-on-surface-variant")}>
                      {desc}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Name & domain */}
        <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
          <div className="flex flex-col gap-gutter-xs">
            <FieldLabel htmlFor="title">Tên chương trình đào tạo</FieldLabel>
            <Input id="title" placeholder="Ví dụ: Kiến trúc Microservices với Go" aria-invalid={!!errors.title} {...register("title")} />
            <FieldError message={errors.title?.message} />
            {similar.length > 0 && (
              <div className="rounded-base bg-tag-amber px-3 py-2 text-body-sm text-on-tag-amber" role="status">
                <p className="flex items-center gap-1 font-semibold">
                  <Icon name="content_copy" className="text-[16px]" /> Có thể trùng với:
                </p>
                <ul className="mt-1 flex flex-col gap-1">
                  {similar.map((s) => (
                    <li key={s.code} className="flex items-center gap-2">
                      <Link href={`/ideas/${s.code}`} target="_blank" className="underline">
                        {s.code} · {s.title}
                      </Link>
                      <StatusTag status={s.status} size="sm" />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <FieldLabel htmlFor="category">Lĩnh vực công nghệ</FieldLabel>
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="category" className="w-full" aria-invalid={!!errors.categoryId}>
                    <SelectValue placeholder="Chọn lĩnh vực" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError message={errors.categoryId?.message} />
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <FieldLabel htmlFor="summary" hint="Hiển thị trên thẻ Kanban">Mô tả ngắn</FieldLabel>
          <Input id="summary" placeholder="Một câu nêu bài toán và đối tượng học viên" aria-invalid={!!errors.summary} {...register("summary")} />
          <FieldError message={errors.summary?.message} />
        </div>

        {/* Enterprise / logistics block */}
        <div className="grid grid-cols-1 gap-gutter-md rounded-md bg-surface-container-low p-gutter-md md:grid-cols-2">
          {enterprise && (
            <div className="flex flex-col gap-gutter-xs md:col-span-2">
              <FieldLabel htmlFor="partner">Tên doanh nghiệp / Đối tác</FieldLabel>
              <div className="grid gap-gutter-sm md:grid-cols-2">
                <Select
                  value={partnerValue}
                  onValueChange={(v) => {
                    if (v === NEW_PARTNER) {
                      setValue("partnerId", null);
                      setValue("newPartnerName", values.newPartnerName || " ");
                    } else {
                      setValue("partnerId", v, { shouldValidate: true });
                      setValue("newPartnerName", "");
                    }
                  }}
                >
                  <SelectTrigger id="partner" className="w-full bg-surface-container-lowest" aria-invalid={!!errors.partnerId}>
                    <SelectValue placeholder="Chọn đối tác" />
                  </SelectTrigger>
                  <SelectContent>
                    {partners.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                    <SelectItem value={NEW_PARTNER}>+ Đối tác mới…</SelectItem>
                  </SelectContent>
                </Select>
                {partnerValue === NEW_PARTNER && (
                  <Input
                    autoFocus
                    placeholder="Ví dụ: Techcombank Digital"
                    className="bg-surface-container-lowest"
                    {...register("newPartnerName", { setValueAs: (v: string) => v.trimStart() })}
                  />
                )}
              </div>
              <FieldError message={errors.partnerId?.message} />
            </div>
          )}
          <div className="flex flex-col gap-gutter-xs">
            <FieldLabel htmlFor="plannedHours">Thời lượng dự kiến (giờ)</FieldLabel>
            <Input id="plannedHours" type="number" min={0} className="bg-surface-container-lowest tabular-nums" {...register("plannedHours")} />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <FieldLabel htmlFor="targetLearners">Quy mô học viên dự kiến</FieldLabel>
            <Input id="targetLearners" type="number" min={0} className="bg-surface-container-lowest tabular-nums" {...register("targetLearners")} />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <FieldLabel htmlFor="deliveryMode">Hình thức</FieldLabel>
            <Controller
              control={control}
              name="deliveryMode"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="deliveryMode" className="w-full bg-surface-container-lowest">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(DELIVERY_LABELS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <FieldLabel htmlFor="plannedLaunch">Dự kiến khai giảng</FieldLabel>
            <Input id="plannedLaunch" type="date" className="bg-surface-container-lowest" {...register("plannedLaunch")} />
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <FieldLabel htmlFor="objectives" hint="≥ 20 ký tự để đủ điều kiện thẩm định">
            Mục tiêu đầu ra &amp; Đề cương sơ bộ
          </FieldLabel>
          <Textarea
            id="objectives"
            rows={4}
            placeholder="Mô tả bài toán kỹ thuật cần giải quyết, năng lực học viên đạt được sau khóa học…"
            {...register("objectives")}
          />
        </div>

        {/* Modules */}
        <div className="flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-label-md">Học phần</p>
              <p className="text-body-sm text-on-surface-variant">
                Tổng {total} giờ · Lab {Math.round(ratio * 100)}% (cần ≥ {Math.round(MIN_LAB_RATIO * 100)}%)
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => modules.append({ title: "", description: "", hours: 6, labHours: 4 })}
            >
              <Icon name="add" className="text-[18px]" /> Thêm học phần
            </Button>
          </div>
          {modules.fields.length > 0 && (
            <ProgressBar
              value={ratio * 100}
              label="Tỷ lệ lab"
              barClassName={ratio >= MIN_LAB_RATIO ? "bg-success" : "bg-warning"}
            />
          )}
          <ol className="flex flex-col gap-gutter-sm">
            {modules.fields.map((f, i) => (
              <li key={f.id} className="grid grid-cols-[auto_1fr_auto] items-start gap-gutter-sm rounded-md bg-surface-container-low p-gutter-sm sm:p-gutter-md">
                <span className="mt-2 flex size-7 items-center justify-center rounded-full bg-secondary-container text-label-md text-on-secondary-container">
                  {i + 1}
                </span>
                <div className="grid gap-gutter-sm sm:grid-cols-[1fr_88px_88px]">
                  <Input aria-label={`Tên học phần ${i + 1}`} placeholder="Tên học phần" className="bg-surface-container-lowest" {...register(`modules.${i}.title`)} />
                  <Input aria-label="Tổng giờ" type="number" step="0.5" min={0} placeholder="Giờ" className="bg-surface-container-lowest tabular-nums" {...register(`modules.${i}.hours`)} />
                  <Input aria-label="Giờ lab" type="number" step="0.5" min={0} placeholder="Lab" className="bg-surface-container-lowest tabular-nums" {...register(`modules.${i}.labHours`)} />
                  <Textarea aria-label="Mô tả học phần" rows={2} placeholder="Nội dung chính, bài lab" className="min-h-14 bg-surface-container-lowest sm:col-span-3" {...register(`modules.${i}.description`)} />
                  <FieldError message={errors.modules?.[i]?.title?.message ?? errors.modules?.[i]?.labHours?.message ?? errors.modules?.[i]?.hours?.message} />
                </div>
                <div className="flex flex-col">
                  <Button type="button" variant="ghost" size="icon-sm" aria-label="Lên" disabled={i === 0} onClick={() => modules.move(i, i - 1)}>
                    <Icon name="arrow_upward" className="text-[18px]" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label="Xuống" disabled={i === modules.fields.length - 1} onClick={() => modules.move(i, i + 1)}>
                    <Icon name="arrow_downward" className="text-[18px]" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label="Xóa học phần" onClick={() => modules.remove(i)}>
                    <Icon name="delete" className="text-[18px]" />
                  </Button>
                </div>
              </li>
            ))}
          </ol>
          {modules.fields.length === 0 && (
            <p className="rounded-md border border-dashed border-outline-variant p-gutter-md text-center text-body-sm text-on-surface-variant">
              Chưa có học phần. Bạn có thể bổ sung sau, nhưng cần ít nhất 1 học phần trước khi gửi thẩm định.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-gutter-sm border-t border-surface-container-high pt-gutter-md">
          {editing ? (
            <Button type="submit" disabled={pending} onClick={() => setIntent("save")}>
              {pending ? "Đang lưu…" : "Lưu thay đổi"}
            </Button>
          ) : (
            <>
              <Button type="submit" variant="secondary" disabled={pending} onClick={() => setIntent("draft")}>
                {pending && intent === "draft" ? "Đang lưu…" : "Lưu nháp"}
              </Button>
              <Button type="submit" disabled={pending} onClick={() => setIntent("submit")}>
                {pending && intent === "submit" ? "Đang gửi…" : "Gửi đề xuất duyệt"}
              </Button>
            </>
          )}
        </div>
      </form>

      <aside className="flex flex-col gap-gutter-md xl:sticky xl:top-20 xl:col-span-4">
        <Panel>
          <div className="flex items-center gap-gutter-sm">
            <span className="flex size-10 items-center justify-center rounded-full bg-tag-violet text-on-tag-violet">
              <Icon name="tips_and_updates" className="text-[22px]" />
            </span>
            <h2 className="text-title-md">Tiêu chuẩn thẩm định ý tưởng</h2>
          </div>
          <ul className="flex flex-col gap-gutter-sm text-body-md text-on-surface-variant">
            {checks.map((c) => (
              <li key={c.key} className="flex items-start gap-2">
                <Icon
                  name={c.ok ? "check_circle" : "radio_button_unchecked"}
                  filled={c.ok}
                  className={cn("text-[20px]", c.ok ? "text-success" : "text-outline")}
                />
                <span className={c.ok ? "text-on-surface" : undefined}>{c.label}</span>
              </li>
            ))}
            {enterprise && (
              <li className="flex items-start gap-2">
                <Icon name="info" className="text-[20px] text-warning" />
                <span>Hồ sơ Doanh nghiệp cần đính kèm yêu cầu bảo mật hoặc hạ tầng của đối tác (thêm ở trang chi tiết sau khi lưu).</span>
              </li>
            )}
          </ul>
        </Panel>
        <Panel className="gap-gutter-sm">
          <h2 className="text-title-md">Luồng sau khi gửi</h2>
          <ol className="flex flex-col gap-2 text-body-md text-on-surface-variant">
            <li><b className="text-on-surface">1. Sơ duyệt:</b> Quản lý đào tạo chấp nhận ý tưởng.</li>
            <li><b className="text-on-surface">2. Xây dựng:</b> hoàn thiện học phần, tỷ lệ lab, tài liệu.</li>
            <li><b className="text-on-surface">3. Thẩm định:</b> hội đồng {enterprise ? "≥ 3" : "≥ 2"} chuyên gia chấm điểm.</li>
            {enterprise && <li><b className="text-on-surface">4. Duyệt B2B:</b> Chuyên môn, Kinh doanh và Đối tác xác nhận.</li>}
            <li><b className="text-on-surface">{enterprise ? "5" : "4"}. Triển khai.</b></li>
          </ol>
        </Panel>
      </aside>
    </div>
  );
}
