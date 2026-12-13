import { getTranslations } from "next-intl/server";
import { Link } from "@/lib/navigation";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { localizePath } from "@/lib/constants/app";
import { canOpenAdminSection } from "@/server/auth/admin-policy";
import { getAuthSession } from "@/server/auth/session";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default async function AdminLayout(
  props: {
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
  }
) {
  const params = await props.params;

  const {
    children
  } = props;

  const session = await getAuthSession();
  const decision = canOpenAdminSection(session, "root");

  if (!decision.allowed && decision.reason === "sign-in-required") {
    redirect(localizePath(params.locale, "/admin-sign-in"));
  }

  if (!decision.allowed) {
    // Conceal the existence of internal administration routes from authenticated
    // accounts that do not have a staff administration role.
    notFound();
  }

  const t = await getTranslations({locale:params.locale,namespace:"adminOperations"});
  const auth = await getTranslations({ locale: params.locale, namespace: "adminSignIn" });
  return <>
    <nav className="page-shell flex flex-wrap gap-x-6 gap-y-3 border-b border-border py-5 text-sm">
      <Link href="/admin">{(await getTranslations({locale:params.locale,namespace:"adminDashboard"}))("title")}</Link>
      {canOpenAdminSection(session,"content").allowed ? <><Link href="/admin/content">{t("newItem")}</Link><Link href="/admin/content/profiles">{t("profiles")}</Link>{session.identity?.role === "admin" ? <Link href="/admin/content/inbox">{({ ar: "الرسائل", fa: "پیام‌ها", fr: "Messages", en: "Messages" } as Record<string,string>)[params.locale] ?? "Messages"}</Link> : null}</> : null}
      {session.identity?.role === "admin" ? <Link href="/admin/settings/donations">{({ ar: "التبرعات", fa: "کمک‌های مالی", fr: "Dons", en: "Donations" } as Record<string,string>)[params.locale] ?? "Donations"}</Link> : null}
      <Link href="/admin/help">{t("help")}</Link>
      <form action="/api/auth/logout" method="post" className="ms-auto">
        <button type="submit" className="underline underline-offset-4">{auth("logout")}</button>
      </form>
    </nav>
    {children}
  </>;
}
