import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth/session";
import { getBuiltInProduct } from "@/lib/catalog/products";
import {
  getShopProductRow,
  newShopProductId,
  upsertShopProduct,
  type ShopSection,
} from "@/lib/catalog/shop-db";
import { setStockLeft } from "@/lib/catalog/stock";
import { isDatabaseConfigured } from "@/lib/db";
import { isAllowedMediaUrl, isVideoUrl } from "@/lib/media";

function fail(error: string, status = 400) {
  return Response.json({ ok: false, error }, { status });
}

/** Owner: create or update a product. Built-in products are edited by id. */
export async function POST(request: Request) {
  await requireOwner();
  if (!isDatabaseConfigured()) return fail("Database is not configured.", 500);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return fail("Could not read the form.");

  const existingId = String(body.id ?? "").trim();
  const nameEn = String(body.nameEn ?? "").trim().slice(0, 120);
  const descriptionEn = String(body.descriptionEn ?? "").trim().slice(0, 4000);
  const price = Number(String(body.price ?? "").replace(",", "."));
  const stockRaw = String(body.stock ?? "").trim();
  const stock = stockRaw === "" ? null : Number(stockRaw);
  const media = Array.isArray(body.media) ? body.media.map(String).filter(isAllowedMediaUrl).slice(0, 12) : [];

  if (!nameEn) return fail("Add a product name.");
  if (!descriptionEn) return fail("Add a description.");
  if (!Number.isFinite(price) || price < 0.5 || price > 1000) {
    return fail("Price must be between CA$0.50 and CA$1,000.");
  }
  if (stock !== null && (!Number.isInteger(stock) || stock < 0 || stock > 9999)) {
    return fail("Stock must be a whole number (0–9999), or empty for unlimited.");
  }

  const builtIn = existingId ? getBuiltInProduct(existingId) : undefined;
  if (builtIn && builtIn.family !== "sticker") return fail("This product cannot be edited here.");
  const existing = existingId ? await getShopProductRow(existingId) : null;
  if (existingId && !existing && !builtIn) return fail("Product not found.", 404);
  if (!builtIn && !media.some((url) => !isVideoUrl(url))) return fail("Add at least one photo.");

  const section: ShopSection = builtIn
    ? builtIn.section === "postcard"
      ? "postcard"
      : "sticker"
    : body.section === "postcard"
      ? "postcard"
      : "sticker";
  const id = existingId || (await newShopProductId(nameEn));

  await upsertShopProduct({
    id,
    section,
    nameEn,
    descriptionEn,
    amountCadCents: Math.round(price * 100),
    mediaUrls: media,
    active: existing?.active ?? true,
  });
  await setStockLeft(id, stock);

  revalidatePath("/owner/catalog");
  return Response.json({ ok: true, id });
}
