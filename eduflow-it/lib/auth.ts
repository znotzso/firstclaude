import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getRepo } from "./repo";
import { isSupabaseConfigured } from "./supabase/config";
import { createSupabaseServer } from "./supabase/server";
import type { User } from "./types";

export const DEMO_USER_COOKIE = "eduflow_demo_user";

/** The signed-in user, or null. Reads the session at request time. */
export const getSessionUser = cache(async (): Promise<User | null> => {
  if (!isSupabaseConfigured) {
    const id = (await cookies()).get(DEMO_USER_COOKIE)?.value;
    if (!id) return null;
    return (await getRepo()).getUser(id);
  }
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  return (await getRepo()).getUser(data.user.id);
});

/** The signed-in user; sends visitors without a session to /login. */
export async function requireUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}
