import "server-only";
import { ActionError } from "@/lib/services";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/** Run an action body and turn thrown errors into a message for a toast. */
export async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    // Let Next.js handle redirect()/notFound() control flow.
    if (
      err &&
      typeof err === "object" &&
      "digest" in err &&
      typeof (err as { digest: unknown }).digest === "string" &&
      /^NEXT_(REDIRECT|HTTP_ERROR_FALLBACK)/.test((err as { digest: string }).digest)
    ) {
      throw err;
    }
    if (err instanceof ActionError) return { ok: false, error: err.message };
    console.error(err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Đã có lỗi xảy ra, vui lòng thử lại.",
    };
  }
}
