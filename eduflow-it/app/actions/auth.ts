"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_USER_COOKIE } from "@/lib/auth";
import { appUrl } from "@/lib/email";
import { getRepo } from "@/lib/repo";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServer } from "@/lib/supabase/server";
import { z } from "zod";

/** Demo mode: sign in as one of the sample people. */
export async function signInDemoAction(userId: string, next = "/ideas") {
  if (isSupabaseConfigured) redirect("/login");
  const user = await (await getRepo()).getUser(userId);
  if (!user) redirect("/login");
  (await cookies()).set(DEMO_USER_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect(next.startsWith("/") ? next : "/ideas");
}

export async function signInWithGoogleAction(next = "/ideas") {
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: appUrl(`/auth/callback?next=${encodeURIComponent(next)}`),
    },
  });
  if (error || !data.url) redirect("/login?error=oauth");
  redirect(data.url);
}

export async function signInWithEmailAction(
  _prev: { ok: boolean; message: string } | null,
  formData: FormData,
) {
  const email = z.email().safeParse(String(formData.get("email") ?? "").trim());
  if (!email.success) return { ok: false, message: "Email không hợp lệ." };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.data,
    options: { emailRedirectTo: appUrl("/auth/callback") },
  });
  if (error) return { ok: false, message: error.message };
  return {
    ok: true,
    message: "Đã gửi link đăng nhập. Hãy mở email và bấm vào link để vào EduFlow.",
  };
}

export async function signOutAction() {
  if (isSupabaseConfigured) {
    const supabase = await createSupabaseServer();
    await supabase.auth.signOut();
  } else {
    (await cookies()).delete(DEMO_USER_COOKIE);
  }
  redirect("/login");
}
