import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/ds";
import { Icon } from "@/components/icon";
import { PrintButton } from "@/components/report/print-button";
import { ReportView } from "@/components/report/report-view";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { fmtDateTime } from "@/lib/format";
import { getRepo } from "@/lib/repo";
import { buildReport } from "@/lib/reports";

export const metadata: Metadata = { title: "Báo cáo" };

export default function ReportsPage() {
  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        title="Tổng quan & Báo cáo đào tạo"
        description={
          <Suspense fallback="Đang tải số liệu…">
            <Subtitle />
          </Suspense>
        }
        actions={
          <div className="flex flex-wrap gap-gutter-sm print:hidden">
            <Button variant="outline" asChild>
              <a href="/api/export/ideas" download>
                <Icon name="table_view" className="text-[20px]" /> Xuất Excel
              </a>
            </Button>
            <PrintButton />
            <Button asChild>
              <Link href="/ideas/new">
                <Icon name="add" className="text-[20px]" /> Tạo ý tưởng
              </Link>
            </Button>
          </div>
        }
      />
      <Suspense fallback={<ReportSkeleton />}>
        <Report />
      </Suspense>
    </div>
  );
}

async function load() {
  await requireUser();
  const repo = await getRepo();
  const [ideas, history, categories, partners] = await Promise.all([
    repo.listIdeas(),
    repo.listHistory(),
    repo.listCategories(),
    repo.listPartners(),
  ]);
  return buildReport(ideas, history, categories, partners);
}

async function Subtitle() {
  const data = await load();
  return (
    <>
      Số liệu {data.quarter} · cập nhật {fmtDateTime(new Date().toISOString())}
    </>
  );
}

async function Report() {
  return <ReportView data={await load()} />;
}

function ReportSkeleton() {
  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-gutter-lg xl:grid-cols-12">
        <Skeleton className="h-80 rounded-xl xl:col-span-5" />
        <Skeleton className="h-80 rounded-xl xl:col-span-7" />
      </div>
    </div>
  );
}
