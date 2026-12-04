import { getSessionUser } from "@/lib/auth";
import { getRepo } from "@/lib/repo";
import { createSupabaseServer } from "@/lib/supabase/server";

/** Download an attachment: a short-lived signed URL from Supabase Storage (RLS applies). */
export async function GET(_req: Request, ctx: RouteContext<"/api/attachments/[id]">) {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { id } = await ctx.params;
  const repo = await getRepo();
  const att = await repo.getAttachment(id);
  if (!att) return new Response("Không tìm thấy tệp.", { status: 404 });

  if (repo.mode !== "supabase" || !att.storagePath) {
    return new Response(
      `Chế độ demo chỉ lưu thông tin tệp "${att.name}", không lưu nội dung. Kết nối Supabase để tải tệp thật.`,
      { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  }

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.storage
    .from("attachments")
    .createSignedUrl(att.storagePath, 60, { download: att.name });
  if (error || !data) return new Response("Không tạo được link tải.", { status: 500 });
  return Response.redirect(data.signedUrl, 302);
}
