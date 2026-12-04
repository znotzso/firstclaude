"use client";
import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./config";

let client: ReturnType<typeof createBrowserClient> | null = null;

/** Browser client, used for Realtime subscriptions. Null in demo mode. */
export function getSupabaseBrowser() {
  if (!isSupabaseConfigured) return null;
  client ??= createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return client;
}
