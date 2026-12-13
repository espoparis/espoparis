import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/shared/submit-button";
import { localizePath } from "@/lib/constants/app";
import { getAdminPasswordConfig } from "@/server/auth/admin-password";
import { getAuthProviderReadiness } from "@/server/auth/providers";
import { isCmsConfigured } from "@/server/content/cms-repository";
import { adminPasswordSignIn } from "./actions";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminSignInPage(props: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { locale } = await props.params;
  const { error } = await props.searchParams;
  const t = await getTranslations({ locale, namespace: "adminSignIn" });
  const ready = Boolean(getAdminPasswordConfig()) && isCmsConfigured();
  const google = getAuthProviderReadiness().google;
  const googleStart = `/api/auth/google/start?locale=${encodeURIComponent(locale)}&returnTo=${encodeURIComponent(localizePath(locale, "/admin"))}`;
  return (
    <section className="page-shell pb-24 pt-16 sm:pt-24">
      <div className="mx-auto max-w-lg rounded-sm border border-border bg-card p-7 shadow-sm sm:p-10">
        <h1 className="font-display text-4xl">{t("title")}</h1>
        <p className="mt-4 text-sm leading-7 text-muted-foreground">{t("description")}</p>
        {!ready || error === "unavailable" ? <p className="mt-5 text-sm text-destructive" role="alert">{t("unavailable")}</p>
          : error === "invalid" ? <p className="mt-5 text-sm text-destructive" role="alert">{t("invalid")}</p> : null}
        {ready ? (
          <form action={adminPasswordSignIn.bind(null, locale)} className="mt-7 space-y-5">
            <label className="block text-sm font-medium">
              {t("username")}
              <input name="username" type="email" autoComplete="username" dir="ltr" maxLength={200} required className="mt-2 block w-full rounded-sm border border-border bg-background p-3" />
            </label>
            <label className="block text-sm font-medium">
              {t("password")}
              <input name="password" type="password" autoComplete="current-password" maxLength={256} required className="mt-2 block w-full rounded-sm border border-border bg-background p-3" />
            </label>
            <SubmitButton className="w-full" pendingLabel={t("pending")}>{t("submit")}</SubmitButton>
          </form>
        ) : null}
        {google ? <Button variant="outline" className="mt-5 w-full" asChild><a href={googleStart}>{t("google")}</a></Button> : null}
      </div>
    </section>
  );
}
