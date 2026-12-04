import type { Metadata } from "next";
import { Suspense } from "react";
import { signInDemoAction, signInWithGoogleAction } from "@/app/actions/auth";
import { UserAvatar } from "@/components/ds";
import { Icon } from "@/components/icon";
import { BrandMark } from "@/components/shell/rail";
import { demoRepo } from "@/lib/repo/demo";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ROLE_LABELS } from "@/lib/workflow";
import { EmailSignIn } from "./email-sign-in";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(480px,560px)]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-rail p-section text-on-rail lg:flex">
        <div className="flex items-center gap-3">
          <BrandMark />
          <span className="font-headline text-headline-md">EduFlow IT</span>
        </div>
        <div className="max-w-lg">
          <h1 className="font-display text-display-lg">
            Từ ý tưởng đến chương trình đào tạo CNTT, trên một bảng duy nhất.
          </h1>
          <p className="mt-gutter-md text-body-lg text-on-rail/75">
            Đề xuất, xây dựng đề cương, thẩm định bởi hội đồng chuyên gia và phê duyệt gói
            Doanh nghiệp (B2B) với đối tác.
          </p>
          <ul className="mt-gutter-xl grid gap-gutter-sm text-body-md text-on-rail/85">
            {[
              ["view_kanban", "Kanban theo vòng đời ý tưởng"],
              ["rate_review", "Scorecard hội đồng có trọng số"],
              ["verified_user", "Luồng duyệt B2B 3 bên, có link xác nhận cho đối tác"],
              ["analytics", "Báo cáo hiệu suất chuyển đổi theo quý"],
            ].map(([icon, text]) => (
              <li key={icon} className="flex items-center gap-3">
                <span className="flex size-8 items-center justify-center rounded-full bg-rail-active">
                  <Icon name={icon} className="text-[18px]" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-rail-active/40 blur-3xl" />
        <p className="text-body-sm text-on-rail/60">© 2026 EduFlow IT</p>
      </section>

      <section className="flex items-center justify-center p-gutter-lg">
        <div className="w-full max-w-md">
          <div className="mb-gutter-xl flex items-center gap-3 lg:hidden">
            <BrandMark className="rounded-full bg-rail p-1" />
            <span className="font-headline text-headline-md">EduFlow IT</span>
          </div>
          <Suspense fallback={null}>
            <LoginBody searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </div>
  );
}

async function LoginBody({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") ? sp.next : "/ideas";
  const error = typeof sp.error === "string" ? sp.error : null;

  if (!isSupabaseConfigured) {
    const users = await demoRepo.listUsers();
    return (
      <div className="flex flex-col gap-gutter-lg">
        <div>
          <h2 className="font-headline text-headline-lg">Chọn vai trò để trải nghiệm</h2>
          <p className="mt-1 text-body-md text-on-surface-variant">
            Ứng dụng đang chạy <b>chế độ demo</b> với dữ liệu mẫu (chưa kết nối Supabase). Mỗi
            vai trò thấy và làm được những việc khác nhau trong luồng duyệt.
          </p>
        </div>
        <ul className="flex flex-col gap-gutter-sm">
          {users.map((u) => (
            <li key={u.id}>
              <form action={signInDemoAction.bind(null, u.id, next)}>
                <button
                  type="submit"
                  className="flex w-full items-center gap-gutter-md rounded-md bg-surface-container-lowest p-gutter-md text-left shadow-sm ring-primary transition-shadow duration-state-change hover:ring-2"
                >
                  <UserAvatar user={u} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-title-md">{u.fullName}</span>
                    <span className="block text-body-sm text-on-surface-variant">
                      {ROLE_LABELS[u.role]}
                      {u.title && u.title !== ROLE_LABELS[u.role] ? ` · ${u.title}` : ""}
                    </span>
                  </span>
                  <Icon name="arrow_forward" className="text-[20px] text-primary" />
                </button>
              </form>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h2 className="font-headline text-headline-lg">Đăng nhập</h2>
        <p className="mt-1 text-body-md text-on-surface-variant">
          Dùng tài khoản Google công ty hoặc nhận link đăng nhập qua email.
        </p>
      </div>
      {error && (
        <p role="alert" className="rounded-base bg-error-container px-gutter-md py-gutter-sm text-body-md text-on-error-container">
          Đăng nhập chưa thành công, vui lòng thử lại.
        </p>
      )}
      <form action={signInWithGoogleAction.bind(null, next)}>
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-3 rounded-full bg-surface-container-lowest px-gutter-lg py-3 text-label-lg shadow-sm ring-1 ring-outline-variant transition-colors hover:bg-surface-container-low"
        >
          <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
            <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
          </svg>
          Tiếp tục với Google
        </button>
      </form>
      <div className="flex items-center gap-3 text-label-sm text-outline">
        <span className="h-px flex-1 bg-outline-variant" /> HOẶC <span className="h-px flex-1 bg-outline-variant" />
      </div>
      <EmailSignIn />
    </div>
  );
}
