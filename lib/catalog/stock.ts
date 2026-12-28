import "server-only";
import {
  allCatalogProducts,
  getCatalogProduct,
  type CatalogProduct,
} from "@/lib/catalog/products";
import { getClubIssueByStartKey } from "@/lib/catalog/club-issues";
import { parseSnailMailProductId } from "@/lib/catalog/snail-mail";
import { getPrisma, requirePrisma } from "@/lib/db";

/** Stock row id for a Mail Club issue (envelopes left for new members). */
export function clubIssueStockKey(slug: string): string {
  return `club:${slug}`;
}

/**
 * Which stock count an item uses: its own id, or for a club package that
 * starts with an issue, that issue's envelope count.
 */
export function stockKeyForProductId(productId: string): string {
  const parsed = parseSnailMailProductId(productId);
  if (parsed) {
    const issue = parsed.startKey ? getClubIssueByStartKey(parsed.startKey) : undefined;
    return issue ? clubIssueStockKey(issue.slug) : productId;
  }
  return productId;
}

/**
 * Live stock. The ProductStock table holds the current count once an item has
 * sold or the owner has set it (-1 = not tracked). With no row, a code
 * catalog item's starting `stockLeft` is used; other items are not tracked.
 * Raw SQL keeps this working without regenerating the Prisma client.
 */

/** productId → pieces left, for every tracked product. */
export async function getStockLevels(): Promise<Map<string, number>> {
  const levels = new Map<string, number>();
  for (const product of allCatalogProducts()) {
    if (product.stockLeft !== undefined) levels.set(product.id, product.stockLeft);
  }
  const prisma = getPrisma();
  if (!prisma) return levels;
  try {
    const rows = await prisma.$queryRaw<{ productId: string; quantity: number }[]>`
      SELECT "productId", "quantity" FROM "ProductStock"`;
    for (const row of rows) {
      const quantity = Number(row.quantity);
      if (quantity < 0) levels.delete(row.productId);
      else levels.set(row.productId, quantity);
    }
  } catch (error) {
    // Table missing (migration not run yet) or DB down: starting counts.
    console.error("[stock] read failed", error);
  }
  return levels;
}

export async function getStockRecord(): Promise<Record<string, number>> {
  return Object.fromEntries(await getStockLevels());
}

/** Pieces left for one product, or undefined when it is not tracked. */
export async function getStockLeft(productId: string): Promise<number | undefined> {
  return (await getStockLevels()).get(productId);
}

/** Lower stock after a paid order. Call once per new order. Never below zero. */
export async function decrementStockForOrder(
  items: { catalogProductId: string; quantity: number }[],
): Promise<void> {
  const prisma = requirePrisma();
  const lines = items
    .map((item) => ({ item, product: getCatalogProduct(item.catalogProductId) }))
    .filter(
      (entry): entry is { item: (typeof items)[number]; product: CatalogProduct } =>
        Boolean(entry.product) && entry.item.quantity > 0,
    );
  if (lines.length === 0) return;
  await prisma.$transaction(
    lines.map(({ item, product }) =>
      product.family === "snail_mail"
        ? // A club package uses one envelope of its starting issue.
          prisma.$executeRaw`
            UPDATE "ProductStock"
            SET "quantity" = GREATEST(0, "quantity" - ${item.quantity}::int), "updatedAt" = NOW()
            WHERE "productId" = ${stockKeyForProductId(item.catalogProductId)} AND "quantity" >= 0
              AND ${stockKeyForProductId(item.catalogProductId)} LIKE 'club:%'`
        : product.stockLeft !== undefined
        ? prisma.$executeRaw`
            INSERT INTO "ProductStock" ("productId", "quantity", "updatedAt")
            VALUES (${item.catalogProductId}, GREATEST(0, ${product.stockLeft}::int - ${item.quantity}::int), NOW())
            ON CONFLICT ("productId") DO UPDATE
            SET "quantity" = CASE WHEN "ProductStock"."quantity" < 0 THEN "ProductStock"."quantity"
                                  ELSE GREATEST(0, "ProductStock"."quantity" - ${item.quantity}::int) END,
                "updatedAt" = NOW()`
        : prisma.$executeRaw`
            UPDATE "ProductStock"
            SET "quantity" = GREATEST(0, "quantity" - ${item.quantity}::int), "updatedAt" = NOW()
            WHERE "productId" = ${item.catalogProductId} AND "quantity" >= 0`,
    ),
  );
}

/** Owner: set the count (null = not tracked / unlimited). */
export async function setStockLeft(productId: string, quantity: number | null): Promise<void> {
  const safe = quantity === null ? -1 : Math.max(0, Math.min(9999, Math.floor(quantity)));
  await requirePrisma().$executeRaw`
    INSERT INTO "ProductStock" ("productId", "quantity", "updatedAt")
    VALUES (${productId}, ${safe}::int, NOW())
    ON CONFLICT ("productId") DO UPDATE
    SET "quantity" = ${safe}::int, "updatedAt" = NOW()`;
}
