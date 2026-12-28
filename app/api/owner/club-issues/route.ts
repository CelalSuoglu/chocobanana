import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth/session";
import { BUILT_IN_CLUB_ISSUES, issueSlugFor } from "@/lib/catalog/club-issues";
import { listClubIssueRows, upsertClubIssue } from "@/lib/catalog/shop-db";
import { clubIssueStockKey, setStockLeft } from "@/lib/catalog/stock";
import { isDatabaseConfigured } from "@/lib/db";
import { isAllowedMediaUrl, isVideoUrl } from "@/lib/media";

function fail(error: string, status = 400) {
  return Response.json({ ok: false, error }, { status });
}

/** Owner: add a Mail Club issue, or edit one (built-in ones too) by slug. */
export async function POST(request: Request) {
  await requireOwner();
  if (!isDatabaseConfigured()) return fail("Database is not configured.", 500);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return fail("Could not read the form.");

  const existingSlug = String(body.slug ?? "").trim();
  const titleEn = String(body.titleEn ?? "").trim().slice(0, 160);
  const bodyEn = String(body.bodyEn ?? "").trim().slice(0, 4000);
  const number = Number(body.number);
  const stockRaw = String(body.stock ?? "").trim();
  const stock = stockRaw === "" ? null : Number(stockRaw);
  if (stock !== null && (!Number.isInteger(stock) || stock < 0 || stock > 9999)) {
    return fail("Envelopes left must be a whole number (0 = sold out), or empty for unlimited.");
  }
  const media = Array.isArray(body.media) ? body.media.map(String).filter(isAllowedMediaUrl).slice(0, 12) : [];

  const rows = await listClubIssueRows();
  const builtIn = BUILT_IN_CLUB_ISSUES.find((issue) => issue.slug === existingSlug);
  const row = rows.find((r) => r.slug === existingSlug);

  let year: number;
  let month: number;
  let slug: string;
  if (existingSlug) {
    if (!builtIn && !row) return fail("Issue not found.", 404);
    year = builtIn?.year ?? row!.year;
    month = builtIn?.month ?? row!.month;
    slug = existingSlug;
  } else {
    year = Number(body.year);
    month = Number(body.month);
    if (!Number.isInteger(year) || year < 2026 || year > 2100) return fail("Choose a year.");
    if (!Number.isInteger(month) || month < 1 || month > 12) return fail("Choose a month.");
    slug = issueSlugFor(year, month);
    if (BUILT_IN_CLUB_ISSUES.some((issue) => issue.slug === slug) || rows.some((r) => r.slug === slug)) {
      return fail("That month already has an issue. Edit it instead.");
    }
  }

  if (!builtIn) {
    if (!titleEn) return fail("Add a title.");
    if (!bodyEn) return fail("Add what is inside the envelope.");
    if (!media.some((url) => !isVideoUrl(url))) return fail("Add at least one photo.");
  }
  if (!Number.isInteger(number) || number < 1 || number > 999) return fail("Issue number must be 1 or more.");

  await upsertClubIssue({
    slug,
    year,
    month,
    number,
    titleEn,
    bodyEn,
    mediaUrls: media,
    active: row?.active ?? true,
  });

  await setStockLeft(clubIssueStockKey(slug), stock);

  revalidatePath("/owner/club");
  return Response.json({ ok: true, slug });
}
