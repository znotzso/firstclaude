import type { Metadata } from "next";
import { Suspense } from "react";
import { IdeaForm } from "@/components/idea/idea-form";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { getRepo } from "@/lib/repo";

export const metadata: Metadata = { title: "Đề xuất ý tưởng mới" };

export default function NewIdeaPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[720px] rounded-xl" />}>
      <NewIdea />
    </Suspense>
  );
}

async function NewIdea() {
  await requireUser();
  const repo = await getRepo();
  const [categories, partners] = await Promise.all([repo.listCategories(), repo.listPartners()]);
  return <IdeaForm categories={categories} partners={partners} />;
}
