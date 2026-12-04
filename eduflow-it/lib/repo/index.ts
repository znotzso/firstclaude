import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { cache } from "react";
import { isSupabaseConfigured } from "../supabase/config";
import { createSupabaseAdmin, createSupabaseServer } from "../supabase/server";
import { demoRepo } from "./demo";
import { supabaseRepo } from "./supabase";
import type { Repo } from "./types";

export type { Repo } from "./types";

/**
 * Storage for the current request.
 */
export const getRepo = cache(async (): Promise<Repo> => {
  // Data, clocks and ids below are per request, never part of the static shell.
  await cookies();
  await io();
  if (!isSupabaseConfigured) return demoRepo;
  return supabaseRepo(await createSupabaseServer());
});

/** Repo with service-role rights, for requests with no signed-in user. */
export function getAdminRepo(): Repo {
  if (!isSupabaseConfigured) return demoRepo;
  return supabaseRepo(createSupabaseAdmin());
}
