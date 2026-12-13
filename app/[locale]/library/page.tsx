import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LibraryShell } from "@/features/library/components/library-shell";
import { buildPageMetadata } from "@/lib/seo";
import { digitalLibraryRepository } from "@/server/digital/repository";
import { getPublicCmsSnapshot } from "@/server/content/cms-repository";
import { validCmsDocumentReference, validImageReference } from "@/server/media/files";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await props.params;
  const t = await getTranslations({ locale: params.locale, namespace: "library" });
  return buildPageMetadata({
    locale: params.locale,
    path: "/library",
    title: t("title"),
    description: t("description"),
  });
}

export default async function LibraryPage(props: { params: Promise<{ locale: string }> }) {
  const params = await props.params;
  setRequestLocale(params.locale);
  const t = await getTranslations({ locale: params.locale, namespace: "library" });
  const [books, cms] = await Promise.all([digitalLibraryRepository.listPublishedBooks(), getPublicCmsSnapshot()]);
  const editorial = await getTranslations({ locale: params.locale, namespace: "editorial" });
  const publicBooks = cms.items.flatMap((item) => {
    if (item.kind !== "book" || !validCmsDocumentReference(item.document)) return [];
    return [{
      id: `cms-${item.id}`, title: item.title, description: item.excerpt || item.body,
      category: editorial("book"), document: item.document, cover: validImageReference(item.coverImage) ? item.coverImage : undefined,
    }];
  });

  return <LibraryShell copy={t.raw("copy")} books={[...publicBooks, ...books]} />;
}
