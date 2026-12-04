import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmptyState, Panel } from "@/components/ds";
import { IdeaForm } from "@/components/idea/idea-form";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { getRepo } from "@/lib/repo";
import { canEditIdea, STATUS_META } from "@/lib/workflow";

export const metadata: Metadata = { title: "Chỉnh sửa ý tưởng" };

export default function EditIdeaPage({ params }: PageProps<"/ideas/[code]/edit">) {
  return (
    <Suspense fallback={<Skeleton className="h-[720px] rounded-xl" />}>
      <EditIdea params={params} />
    </Suspense>
  );
}

async function EditIdea({ params }: { params: PageProps<"/ideas/[code]/edit">["params"] }) {
  const { code } = await params;
  const user = await requireUser();
  const repo = await getRepo();
  const detail = await repo.getIdeaDetail(decodeURIComponent(code));
  if (!detail) notFound();
  const { idea } = detail;

  if (!canEditIdea(user, idea)) {
    return (
      <Panel className="mx-auto max-w-xl">
        <EmptyState icon="lock" title="Không thể chỉnh sửa ý tưởng này">
          Ý tưởng đang ở trạng thái “{STATUS_META[idea.status].label}”. Chỉ người đề xuất (khi ở Nháp,
          Mới đề xuất, Đang xây dựng) hoặc Quản lý đào tạo mới chỉnh sửa được.{" "}
          <Link href={`/ideas/${idea.code}`} className="text-primary hover:underline">Quay lại</Link>
        </EmptyState>
      </Panel>
    );
  }

  const [categories, partners] = await Promise.all([repo.listCategories(), repo.listPartners()]);
  return (
    <IdeaForm
      categories={categories}
      partners={partners}
      idea={{ id: idea.id, code: idea.code, status: idea.status }}
      initial={{
        segment: idea.segment,
        title: idea.title,
        summary: idea.summary,
        objectives: idea.objectives,
        categoryId: idea.categoryId,
        partnerId: idea.partnerId,
        newPartnerName: "",
        deliveryMode: idea.deliveryMode,
        targetLearners: idea.targetLearners,
        plannedHours: idea.plannedHours,
        plannedLaunch: idea.plannedLaunch ? idea.plannedLaunch.slice(0, 10) : "",
        modules: detail.modules.map((m) => ({
          title: m.title,
          description: m.description,
          hours: m.hours,
          labHours: m.labHours,
        })),
      }}
    />
  );
}
