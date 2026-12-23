import "server-only";
import { randomBytes } from "node:crypto";
import { baseCurrency } from "@/lib/currency/config";
import {
  BUILT_IN_CLUB_ISSUES,
  setClubIssues,
  type ClubIssue,
} from "@/lib/catalog/club-issues";
import {
  catalogProducts,
  getBuiltInProduct,
  getCatalogProduct,
  productMedia,
  setDynamicProducts,
  type CatalogProduct,
} from "@/lib/catalog/products";
import { getPrisma, requirePrisma } from "@/lib/db";
import { firstPhoto } from "@/lib/media";

/**
 * Products the owner adds in the owner panel. Stored with raw SQL so the
 * shop keeps working even before the Prisma client is regenerated.
 */

export type ShopSection = "sticker" | "postcard";

export type ShopProductRow = {
  id: string;
  section: ShopSection;
  nameEn: string;
  descriptionEn: string;
  amountCadCents: number;
  imageIds: string[];
  mediaUrls: string[];
  active: boolean;
  createdAt: Date;
};

export function shopImageSrc(imageId: string): string {
  return `/api/shop-images/${imageId}`;
}

function rowMedia(row: ShopProductRow): string[] {
  return row.mediaUrls.length > 0 ? row.mediaUrls : row.imageIds.map(shopImageSrc);
}

function toCatalogProduct(row: ShopProductRow): CatalogProduct {
  const builtIn = getBuiltInProduct(row.id);
  if (builtIn) {
    // Owner edits to a built-in product: keep its section, family and stock start.
    const media = row.mediaUrls.length > 0 ? row.mediaUrls : productMedia(builtIn);
    return {
      ...builtIn,
      nameEn: row.nameEn,
      descriptionEn: row.descriptionEn,
      amountCadCents: row.amountCadCents,
      media,
      imageSrc: firstPhoto(media, builtIn.imageSrc),
      moreImages: [],
      purchasable: row.active,
    };
  }
  const media = rowMedia(row);
  return {
    id: row.id,
    nameEn: row.nameEn,
    descriptionEn: row.descriptionEn,
    kind: "one_time",
    amountCadCents: row.amountCadCents,
    currency: baseCurrency,
    imageSrc: firstPhoto(media),
    media,
    purchasable: row.active,
    cartEligible: true,
    // Ships like a sticker sheet: per-item postage by region.
    family: "sticker",
    section: row.section,
  };
}

export async function listShopProductRows(): Promise<ShopProductRow[]> {
  const prisma = getPrisma();
  if (!prisma) return [];
  try {
    const rows = await prisma.$queryRaw<ShopProductRow[]>`
      SELECT "id", "section", "nameEn", "descriptionEn", "amountCadCents",
             "imageIds", "mediaUrls", "active", "createdAt"
      FROM "ShopProduct" ORDER BY "createdAt" ASC`;
    return rows.map((row) => ({
      ...row,
      section: row.section === "postcard" ? "postcard" : "sticker",
      amountCadCents: Number(row.amountCadCents),
      imageIds: row.imageIds ?? [],
      mediaUrls: row.mediaUrls ?? [],
    }));
  } catch (error) {
    // Table missing (migration not run yet) or DB down.
    console.error("[shop] product read failed", error);
    return [];
  }
}

/**
 * Load owner-added products into the shared catalog so getCatalogProduct()
 * and the shop lists include them. Call at the start of any server code that
 * looks products up. Returns them for passing to the browser.
 */
export async function loadShopProducts(): Promise<CatalogProduct[]> {
  const [rows] = await Promise.all([listShopProductRows(), loadClubIssues()]);
  const products = rows.map(toCatalogProduct);
  setDynamicProducts(products);
  return products;
}

export async function getShopProductRow(id: string): Promise<ShopProductRow | null> {
  return (await listShopProductRows()).find((row) => row.id === id) ?? null;
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export async function newShopProductId(name: string): Promise<string> {
  const base = slugify(name) || "product";
  const taken = new Set([
    ...catalogProducts.map((product) => product.id),
    ...(await listShopProductRows()).map((row) => row.id),
  ]);
  if (!taken.has(base)) return base;
  for (;;) {
    const candidate = `${base}-${randomBytes(2).toString("hex")}`;
    if (!taken.has(candidate) && !getCatalogProduct(candidate)) return candidate;
  }
}

/** Create or update a product (owner-added, or owner edits of a built-in one). */
export async function upsertShopProduct(row: {
  id: string;
  section: ShopSection;
  nameEn: string;
  descriptionEn: string;
  amountCadCents: number;
  mediaUrls: string[];
  active: boolean;
}): Promise<void> {
  await requirePrisma().$executeRaw`
    INSERT INTO "ShopProduct"
      ("id", "section", "nameEn", "descriptionEn", "amountCadCents", "imageIds", "mediaUrls", "active", "createdAt", "updatedAt")
    VALUES (${row.id}, ${row.section}, ${row.nameEn}, ${row.descriptionEn}, ${row.amountCadCents}::int,
            ARRAY[]::text[], ${row.mediaUrls}::text[], ${row.active}, NOW(), NOW())
    ON CONFLICT ("id") DO UPDATE SET
      "section" = EXCLUDED."section", "nameEn" = EXCLUDED."nameEn",
      "descriptionEn" = EXCLUDED."descriptionEn", "amountCadCents" = EXCLUDED."amountCadCents",
      "mediaUrls" = EXCLUDED."mediaUrls", "updatedAt" = NOW()`;
}

/** Current media for the edit form (owner row, or the built-in photos). */
export function mediaForEditing(row: ShopProductRow | null, id: string): string[] {
  if (row) {
    const media = rowMedia(row);
    if (media.length > 0) return media;
  }
  const builtIn = getBuiltInProduct(id);
  return builtIn ? productMedia(builtIn) : [];
}

export async function setShopProductActive(id: string, active: boolean): Promise<void> {
  await requirePrisma().$executeRaw`
    UPDATE "ShopProduct" SET "active" = ${active}, "updatedAt" = NOW() WHERE "id" = ${id}`;
}

export const SHOP_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const SHOP_IMAGE_MAX_BYTES = 1_500_000;

export async function insertShopImage(contentType: string, data: Buffer): Promise<string> {
  const id = randomBytes(12).toString("hex");
  await requirePrisma().$executeRaw`
    INSERT INTO "ShopImage" ("id", "contentType", "data", "createdAt")
    VALUES (${id}, ${contentType}, ${data}, NOW())`;
  return id;
}

export async function readShopImage(
  id: string,
): Promise<{ contentType: string; data: Uint8Array } | null> {
  if (!/^[a-f0-9]{24}$/.test(id)) return null;
  const prisma = getPrisma();
  if (!prisma) return null;
  const rows = await prisma.$queryRaw<{ contentType: string; data: Uint8Array }[]>`
    SELECT "contentType", "data" FROM "ShopImage" WHERE "id" = ${id}`;
  return rows[0] ?? null;
}

/* ---------------- Mail Club issues ---------------- */

export type ClubIssueRow = {
  slug: string;
  year: number;
  month: number;
  number: number;
  titleEn: string;
  bodyEn: string;
  mediaUrls: string[];
  active: boolean;
};

export async function listClubIssueRows(): Promise<ClubIssueRow[]> {
  const prisma = getPrisma();
  if (!prisma) return [];
  try {
    const rows = await prisma.$queryRaw<ClubIssueRow[]>`
      SELECT "slug", "year", "month", "number", "titleEn", "bodyEn", "mediaUrls", "active"
      FROM "ClubIssue"`;
    return rows.map((row) => ({
      ...row,
      year: Number(row.year),
      month: Number(row.month),
      number: Number(row.number),
      mediaUrls: row.mediaUrls ?? [],
    }));
  } catch (error) {
    console.error("[club] issue read failed", error);
    return [];
  }
}

/** Built-in issues with owner edits applied, plus owner-added issues. */
export async function loadClubIssues(): Promise<ClubIssue[]> {
  const rows = await listClubIssueRows();
  const bySlug = new Map(rows.map((row) => [row.slug, row]));
  const merged: ClubIssue[] = BUILT_IN_CLUB_ISSUES.map((issue) => {
    const row = bySlug.get(issue.slug);
    if (!row) return { ...issue };
    return {
      ...issue,
      titleEn: row.titleEn || undefined,
      bodyEn: row.bodyEn || undefined,
      images: row.mediaUrls.length > 0 ? row.mediaUrls : issue.images,
      hidden: !row.active,
    };
  });
  for (const row of rows) {
    if (BUILT_IN_CLUB_ISSUES.some((issue) => issue.slug === row.slug)) continue;
    merged.push({
      slug: row.slug,
      number: row.number,
      year: row.year,
      month: row.month,
      titleEn: row.titleEn,
      bodyEn: row.bodyEn,
      images: row.mediaUrls,
      hidden: !row.active,
    });
  }
  setClubIssues(merged);
  return merged;
}

export async function upsertClubIssue(row: ClubIssueRow): Promise<void> {
  await requirePrisma().$executeRaw`
    INSERT INTO "ClubIssue"
      ("slug", "year", "month", "number", "titleEn", "bodyEn", "mediaUrls", "active", "createdAt", "updatedAt")
    VALUES (${row.slug}, ${row.year}::int, ${row.month}::int, ${row.number}::int, ${row.titleEn},
            ${row.bodyEn}, ${row.mediaUrls}::text[], ${row.active}, NOW(), NOW())
    ON CONFLICT ("slug") DO UPDATE SET
      "number" = EXCLUDED."number", "titleEn" = EXCLUDED."titleEn", "bodyEn" = EXCLUDED."bodyEn",
      "mediaUrls" = EXCLUDED."mediaUrls", "active" = EXCLUDED."active", "updatedAt" = NOW()`;
}
