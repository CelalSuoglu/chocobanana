import "server-only";
import { randomBytes } from "node:crypto";
import { baseCurrency } from "@/lib/currency/config";
import {
  catalogProducts,
  getCatalogProduct,
  setDynamicProducts,
  type CatalogProduct,
} from "@/lib/catalog/products";
import { getPrisma, requirePrisma } from "@/lib/db";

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
  active: boolean;
  createdAt: Date;
};

export function shopImageSrc(imageId: string): string {
  return `/api/shop-images/${imageId}`;
}

function toCatalogProduct(row: ShopProductRow): CatalogProduct {
  const [first, ...rest] = row.imageIds;
  return {
    id: row.id,
    nameEn: row.nameEn,
    descriptionEn: row.descriptionEn,
    kind: "one_time",
    amountCadCents: row.amountCadCents,
    currency: baseCurrency,
    imageSrc: first ? shopImageSrc(first) : "/logo.jpg",
    moreImages: rest.map(shopImageSrc),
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
             "imageIds", "active", "createdAt"
      FROM "ShopProduct" ORDER BY "createdAt" ASC`;
    return rows.map((row) => ({
      ...row,
      section: row.section === "postcard" ? "postcard" : "sticker",
      amountCadCents: Number(row.amountCadCents),
      imageIds: row.imageIds ?? [],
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
  const products = (await listShopProductRows()).map(toCatalogProduct);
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

export async function insertShopProduct(row: Omit<ShopProductRow, "createdAt">): Promise<void> {
  await requirePrisma().$executeRaw`
    INSERT INTO "ShopProduct"
      ("id", "section", "nameEn", "descriptionEn", "amountCadCents", "imageIds", "active", "createdAt", "updatedAt")
    VALUES (${row.id}, ${row.section}, ${row.nameEn}, ${row.descriptionEn}, ${row.amountCadCents}::int,
            ${row.imageIds}::text[], ${row.active}, NOW(), NOW())`;
}

export async function updateShopProduct(
  id: string,
  data: Pick<ShopProductRow, "section" | "nameEn" | "descriptionEn" | "amountCadCents"> & {
    imageIds?: string[];
  },
): Promise<void> {
  const prisma = requirePrisma();
  if (data.imageIds) {
    await prisma.$executeRaw`
      UPDATE "ShopProduct" SET "section" = ${data.section}, "nameEn" = ${data.nameEn},
        "descriptionEn" = ${data.descriptionEn}, "amountCadCents" = ${data.amountCadCents}::int,
        "imageIds" = ${data.imageIds}::text[], "updatedAt" = NOW()
      WHERE "id" = ${id}`;
  } else {
    await prisma.$executeRaw`
      UPDATE "ShopProduct" SET "section" = ${data.section}, "nameEn" = ${data.nameEn},
        "descriptionEn" = ${data.descriptionEn}, "amountCadCents" = ${data.amountCadCents}::int,
        "updatedAt" = NOW()
      WHERE "id" = ${id}`;
  }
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
