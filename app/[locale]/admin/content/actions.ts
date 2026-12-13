"use server";

import { validateInstitute, type InstituteRecord } from "@/server/content/institute";
import { saveInstitute, deleteInstitute } from "@/server/content/cms-repository";
import { validateFacultyProfile, type FacultyProfile } from "@/server/content/faculty-profile";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getAuthSession } from "@/server/auth/session";
import { normalizePublicDriveBookLink } from "@/server/media/files";
import { canCms, validateCmsItem, validateDailyReflection, type CmsItem, type ContentStatus, type DailyReflection } from "@/server/content/cms";
import { saveFacultyProfile, getCmsAdminSnapshot, deleteCmsItem, deleteDailyReflection, saveCmsItem, saveDailyReflection, transitionCmsItem } from "@/server/content/cms-repository";

function requireIdentity(capability: Parameters<typeof canCms>[1]) {
  return getAuthSession().then((session) => {
    const identity = session.identity;
    if (!session.authenticated || !identity || !canCms(identity.role, capability)) throw new Error("CMS permission denied.");
    return identity;
  });
}

function refreshContent() {
  revalidatePath("/", "layout");
}

function text(data: FormData, key: string) {
  return String(data.get(key) ?? "").trim();
}

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export async function createCmsItemAction(locale: string, data: FormData) {
  const id = text(data, "id");
  const identity = await requireIdentity(id ? "content.edit" : "content.create");
  const current = id ? (await getCmsAdminSnapshot(identity)).items.find((item) => item.id === id) : undefined;
  if (id && !current) throw new Error("Content not found.");
  if (current?.status === "published" && !canCms(identity.role, "content.publish")) throw new Error("Publishing permission required.");
  const title = text(data, "title");
  const publishNow = text(data, "intent") === "publish";
  if (publishNow && !canCms(identity.role, "content.publish")) throw new Error("Publishing permission required.");
  const requestedSlug = text(data, "slug");
  const status = publishNow ? "published" : current?.status ?? "draft";
  const kind = (text(data, "kind") || "news") as CmsItem["kind"];
  const driveLink = kind === "book" ? text(data, "driveLink") : "";
  const uploadedDocument = kind === "book" ? text(data, "document") : "";
  if (driveLink && uploadedDocument) throw new Error("Choose one book file.");
  const document = driveLink ? normalizePublicDriveBookLink(driveLink) : uploadedDocument;
  const item: CmsItem = {
    id: current?.id ?? randomUUID(),
    kind,
    title,
    slug: requestedSlug || current?.slug || slugify(title) || `post-${randomUUID().slice(0, 8)}`,
    excerpt: text(data, "excerpt") || undefined,
    body: text(data, "body") || undefined,
    coverImage: text(data, "coverImage") || undefined,
    document: document || undefined,
    status,
    schedule: {
      publishAt: text(data, "publishAt") || undefined,
      unpublishAt: text(data, "unpublishAt") || undefined,
      priority: current?.schedule?.priority,
    },
    authorEmail: current?.authorEmail ?? identity.email,
    updatedAt: new Date().toISOString(),
  };
  const errors = validateCmsItem(item);
  if (errors.length) throw new Error(`Invalid CMS item: ${errors.join(", ")}`);
  await saveCmsItem(identity, item);
  refreshContent();
}

export async function transitionCmsItemAction(locale: string, data: FormData) {
  const target = text(data, "status") as ContentStatus;
  const capability = target === "published" ? "content.publish" : target === "scheduled" ? "content.schedule" : "content.edit";
  const identity = await requireIdentity(capability);
  await transitionCmsItem(identity, { id: text(data, "id"), status: target });
  refreshContent();
}

export async function deleteCmsItemAction(locale: string, data: FormData) {
  const identity = await requireIdentity("content.delete");
  await deleteCmsItem(identity, text(data, "id"));
  refreshContent();
}

export async function createReflectionAction(locale: string, data: FormData) {
  const identity = await requireIdentity("reflection.manage");
  const id = text(data, "id");
  const current = id ? (await getCmsAdminSnapshot(identity)).reflections.find((item) => item.id === id) : undefined;
  if (id && !current) throw new Error("Reflection not found.");
  if (current?.approved && !canCms(identity.role, "content.publish")) throw new Error("Publishing permission required.");
  const approved = text(data, "approved") === "true";
  if (approved && !canCms(identity.role, "content.publish")) throw new Error("Only the master administrator can approve reflections for public display.");
  const reflection: DailyReflection = {
    id: current?.id ?? randomUUID(),
    kind: (text(data, "kind") || "quran") as DailyReflection["kind"],
    arabicText: text(data, "arabicText"),
    sourceLabel: text(data, "sourceLabel"),
    translations: {
      en: text(data, "translationEn") || undefined,
      fr: text(data, "translationFr") || undefined,
      ar: text(data, "translationAr") || undefined,
      fa: text(data, "translationFa") || undefined,
    },
    occasionLabel: text(data, "occasionLabel") || undefined,
    activeFrom: text(data, "activeFrom") || undefined,
    activeUntil: text(data, "activeUntil") || undefined,
    priority: Number(text(data, "priority") || "10"),
    approved,
  };
  const errors = validateDailyReflection(reflection);
  if (errors.length) throw new Error(`Invalid reflection: ${errors.join(", ")}`);
  await saveDailyReflection(identity, reflection);
  refreshContent();
}

export async function deleteReflectionAction(locale: string, data: FormData) {
  const identity = await requireIdentity("content.delete");
  await deleteDailyReflection(identity, text(data, "id"));
  refreshContent();
}

export async function saveFacultyProfileAction(profile: FacultyProfile) {
  const identity = await requireIdentity("content.edit");
  if (!validateFacultyProfile(profile)) throw new Error("Invalid faculty profile.");
  const previous = (await getCmsAdminSnapshot(identity)).profiles?.find((x) => x.id === profile.id && x.locale === profile.locale);
  if ((profile.approved || previous?.approved) && !canCms(identity.role, "content.publish")) throw new Error("Publishing permission required.");
  await saveFacultyProfile(identity, profile);
  refreshContent();
}

export async function saveInstituteAction(institute: InstituteRecord) {
  const identity = await requireIdentity("content.edit");
  if (!validateInstitute(institute)) throw new Error("Invalid institute.");
  const snapshot = await getCmsAdminSnapshot(identity);
  if (snapshot.state !== "connected") throw new Error("CMS unavailable.");
  const previous = snapshot.institutes?.find(x => x.id === institute.id && x.locale === institute.locale);
  if ((institute.approved || previous?.approved) && !canCms(identity.role, "content.publish")) throw new Error("Publishing permission required.");
  await saveInstitute(identity, institute);
  refreshContent();
}
export async function deleteInstituteAction(id: string, locale: string) {
  const identity = await requireIdentity("content.delete");
  await deleteInstitute(identity, id, locale);
  refreshContent();
}
