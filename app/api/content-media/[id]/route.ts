import { getAuthSession } from "@/server/auth/session";
import { canCms } from "@/server/content/cms";
import { readCmsMedia } from "@/server/content/cms-repository";
import { validateUpload } from "@/server/media/files";
export const runtime = "nodejs";
export async function GET(_request: Request, props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) return new Response(null, { status: 404 });
  try {
    const session = await getAuthSession();
    const identity = session.authenticated && session.identity && canCms(session.identity.role, "content.edit") ? session.identity : undefined;
    const media = await readCmsMedia(id, identity);
    const bytes = Buffer.from(media.base64, "base64");
    const pdf = media.mime === "application/pdf";
    validateUpload(bytes, media.mime, pdf ? "cms-pdf" : "cms-image");
    const headers = new Headers({ "Content-Type": media.mime, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
    if (pdf) headers.set("Content-Disposition", 'attachment; filename="espo-book.pdf"');
    return new Response(new Uint8Array(bytes), { headers });
  } catch { return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } }); }
}
