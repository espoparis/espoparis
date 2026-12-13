import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AdminDashboard } from "@/features/admin/components/admin-dashboard";
import { buildPageMetadata } from "@/lib/seo";
import { getAdminModules, getAdminRoleLabel } from "@/server/admin/dashboard";
import { getAuthSession } from "@/server/auth/session";
import { Link } from "@/lib/navigation";

export async function generateMetadata(props: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await props.params;
  const t = await getTranslations({ locale: params.locale, namespace: "adminDashboard" });
  return buildPageMetadata({ locale: params.locale, path: "/admin", title: t("title"), description: t("description") });
}

export default async function Page(props: { params: Promise<{ locale: string }> }) {
  const params = await props.params;
  setRequestLocale(params.locale);
  const t = await getTranslations({ locale: params.locale, namespace: "adminDashboard" });
  const session = await getAuthSession();
  const role = session.identity?.role ?? "visitor";

  if (session.identity?.provider === "admin-password") {
    const editorial = await getTranslations({ locale: params.locale, namespace: "editorial" });
    return (
      <section className="page-shell py-14">
        <header className="max-w-3xl">
          <h1 className="font-display text-4xl sm:text-5xl">{t("title")}</h1>
          <p className="mt-5 text-lg text-muted-foreground">{editorial("workspaceDescription")}</p>
        </header>
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <Link href="/admin/content" className="rounded-sm border border-border bg-card p-6 outline-offset-4 hover:border-primary">
            <h2 className="font-display text-2xl">{editorial("managePublications")}</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">{editorial("managePublicationsDescription")}</p>
          </Link>
          <Link href="/admin/content/inbox" className="rounded-sm border border-border bg-card p-6 outline-offset-4 hover:border-primary">
            <h2 className="font-display text-2xl">{editorial("manageInbox")}</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">{editorial("manageInboxDescription")}</p>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <AdminDashboard
      copy={t.raw("copy")}
      locale={params.locale}
      email={session.identity?.email ?? "—"}
      roleLabel={getAdminRoleLabel(role)}
      modules={getAdminModules(session)}
    />
  );
}
