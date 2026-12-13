import { getPublicCmsSnapshot } from "@/server/content/cms-repository";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const hostname = new URL(request.url).hostname;
  const isProtectedDeployment = process.env.VERCEL_ENV === "production"
    && hostname === process.env.VERCEL_URL
    && hostname.endsWith(".vercel.app");
  if (process.env.VERCEL_ENV !== "preview" && !isProtectedDeployment) {
    return new Response(null, { status: 404 });
  }
  const snapshot = await getPublicCmsSnapshot();
  const message = snapshot.error;
  const failure = message === "Invalid CMS signature." ? "signature-rejected"
    : message === "CMS_API_SECRET is not configured." ? "google-key-missing"
    : message === "Apps Script shared secret must be at least 32 characters." ? "key-too-short"
    : message && /context|permission|scope/i.test(message) ? "google-permission"
    : message ? "upstream-error" : undefined;
  return Response.json({ storage: snapshot.state, failure }, {
    status: snapshot.state === "connected" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
