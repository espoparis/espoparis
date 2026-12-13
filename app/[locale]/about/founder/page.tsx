import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { AboutFounderSection } from "@/features/marketing/components/about-founder-section";
import { getAboutContent } from "@/features/marketing/about-content";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await props.params;
  const content = await getAboutContent(params.locale);
  return buildPageMetadata({ locale: params.locale, path: "/about/founder", title: content.founder.name, description: content.founder.description });
}

export default async function FounderPage(props: { params: Promise<{ locale: string }> }) {
  const params = await props.params;
  setRequestLocale(params.locale);
  const content = await getAboutContent(params.locale);
  return <div className="page-shell pb-24 pt-12 sm:pt-16 lg:pb-32 lg:pt-20"><AboutFounderSection {...content.founder} /></div>;
}
