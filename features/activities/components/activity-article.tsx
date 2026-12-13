import type { CmsItem } from "@/server/content/cms";
import { validImageReference } from "@/server/media/files";
import { Link } from "@/lib/navigation";
import { getTranslations } from "next-intl/server";
export async function ActivityArticle({ item, compact = false }: { item: CmsItem; compact?: boolean }) {
  const t = await getTranslations("editorial");
  return <article id={`post-${item.id}`} className="scroll-mt-28 border-t border-border py-8">
    {item.coverImage && validImageReference(item.coverImage) ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={item.coverImage} alt={item.title} loading="lazy" className="mb-6 max-h-[36rem] w-full bg-secondary/30 object-contain" />
    ) : null}
    <h2 className="font-display text-2xl sm:text-3xl">{item.title}</h2>
    {item.excerpt ? <p className="mt-4 whitespace-pre-line text-base leading-8 text-muted-foreground">{item.excerpt}</p> : null}
    {!compact && item.body ? <p className="mt-5 whitespace-pre-line text-sm leading-8 text-muted-foreground">{item.body}</p> : null}
    {compact ? <Link href={`/activities#post-${item.id}`} className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">{t("readPost")}<span className="sr-only"> {item.title}</span></Link> : null}
    {item.kind === "registration-announcement" ? <Link href="/register" className="mt-4 block text-sm font-semibold underline underline-offset-4">{t("registration")}</Link> : null}
  </article>;
}
