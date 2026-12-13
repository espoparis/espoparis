export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { JsonLd } from "@/components/shared/json-ld";
import { HomeNewsSection } from "@/features/marketing/components/home-news-section";
import { HomeHero } from "@/features/marketing/components/home-hero";
import { HomeAdmissionsSection, HomeInstitutionalSections } from "@/features/marketing/components/home-institutional-sections";
import { HomeAccessSection } from "@/features/marketing/components/home-access-section";
import { HomeSupportSection } from "@/features/marketing/components/home-support-section";
import { HomeDailyReflection } from "@/features/marketing/components/home-daily-reflection";
import { getAboutContent } from "@/features/marketing/about-content";
import { buildPageMetadata, createWebPageJsonLd } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";
import { getPublicCmsSnapshot } from "@/server/content/cms-repository";
import { selectDailyReflection } from "@/server/content/cms";
import { validImageReference } from "@/server/media/files";



export async function generateMetadata(
  props: {
    params: Promise<{ locale: string }>;
  }
): Promise<Metadata> {
  const params = await props.params;
  const t = await getTranslations({ locale: params.locale, namespace: "home.seo" });

  return buildPageMetadata({
    locale: params.locale,
    path: "/",
    title: t("title"),
    description: t("description"),
    absoluteTitle: true,
  });
}

export default async function Home(
  props: {
    params: Promise<{ locale: string }>;
  }
) {
  const params = await props.params;
  setRequestLocale(params.locale);

  const t = await getTranslations({ locale: params.locale, namespace: "home" });
  const tNav = await getTranslations({ locale: params.locale, namespace: "common.nav" });
  const tActivities = await getTranslations({ locale: params.locale, namespace: "activities" });
  const aboutContent = await getAboutContent(params.locale);
  const cms = await getPublicCmsSnapshot();
  const dailyReflection = selectDailyReflection(cms.reflections);
  const prayerImage = cms.items.find((item) => item.slug === "dua-al-faraj" && item.kind === "announcement")?.coverImage;
  const showPrayer = Boolean(prayerImage && validImageReference(prayerImage));

  return (
    <div className="flex flex-1 flex-col">
      <JsonLd
        data={createWebPageJsonLd({
          locale: params.locale,
          path: "/",
          title: siteConfig.name,
          description: t("seo.description"),
        })}
      />

      {showPrayer ? (
        <section id="dua-al-faraj" aria-labelledby="dua-al-faraj-title" className="page-shell scroll-mt-28 pb-12 pt-8 text-center sm:pt-12" lang="ar" dir="rtl">
          <h2 id="dua-al-faraj-title" className="public-heading-display">دعاء الفرج</h2>
          {/* The CMS supplies the poster. Keep its original aspect ratio so the full prayer is legible. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={prayerImage} alt="النص الكامل لدعاء الفرج باللغة العربية" className="mx-auto mt-6 block h-auto w-full max-w-md rounded-sm" />
        </section>
      ) : null}

      <HomeHero
        badge={t("badge")}
        title={t("title")}
        description={t("description")}
        primaryCta={{
          label: tNav("about"),
          href: "/about",
        }}
        secondaryCta={{
          label: tNav("contact"),
          href: "/contact",
        }}
        highlights={[
          { label: t("featuresSection.items.seminaryStudy.title") },
          { label: t("featuresSection.items.multilingualTeaching.title") },
          { label: t("featuresSection.items.teacherFormation.title") },
        ]}
        featureTitle={t("featuresSection.title")}
        featureDescription={t("featuresSection.description")}
      />

      <HomeInstitutionalSections
        locale={params.locale}
        aboutHref={"/about"}
        registerHref={"/register"}
        content={aboutContent}
      />
      <HomeDailyReflection reflection={dailyReflection} locale={params.locale} copy={t.raw("dailyReflection")} />
      <HomeAccessSection locale={params.locale} copy={t.raw("accessSection")} />
      {!showPrayer ? (
        <HomeNewsSection locale={params.locale} copy={tActivities.raw("copy")} items={cms.items.filter((item) => item.kind !== "book").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))} />
      ) : null}
      <HomeAdmissionsSection locale={params.locale} registerHref={"/register"} content={aboutContent} />
      <HomeSupportSection locale={params.locale} copy={t.raw("supportSection")} />
    </div>
  );
}
