import { Suspense } from "react";
import { Rail } from "@/components/shell/rail";
import { Topbar } from "@/components/shell/topbar";
import { requireUser } from "@/lib/auth";
import { getRepo } from "@/lib/repo";

/**
 * App shell: indigo rail · 64px top bar · workspace. Everything that reads the
 * session streams in behind Suspense so the frame renders instantly.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh bg-surface print:bg-white">
      <div className="contents print:hidden">
        <Suspense fallback={<RailSkeleton />}>
          <RailWithUser />
        </Suspense>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="contents print:hidden">
          <Suspense fallback={<div className="h-16" />}>
            <TopbarWithUser />
          </Suspense>
        </div>
        <main className="flex-1 px-gutter-md pt-gutter-sm pb-gutter-lg sm:px-gutter-lg">
          {children}
        </main>
      </div>
    </div>
  );
}

function RailSkeleton() {
  return <aside className="sticky top-0 hidden h-dvh w-20 shrink-0 bg-rail lg:block" />;
}

async function RailWithUser() {
  const user = await requireUser();
  return <Rail role={user.role} />;
}

async function TopbarWithUser() {
  const user = await requireUser();
  const repo = await getRepo();
  const [notifications, users] = await Promise.all([
    repo.listNotifications(user.id, 20),
    repo.mode === "demo" ? repo.listUsers() : Promise.resolve(null),
  ]);
  return <Topbar user={user} notifications={notifications} demoUsers={users} />;
}
