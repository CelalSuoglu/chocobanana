import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth/session";
import {
  getShopProductRow,
  insertShopImage,
  insertShopProduct,
  newShopProductId,
  SHOP_IMAGE_MAX_BYTES,
  SHOP_IMAGE_TYPES,
  updateShopProduct,
  type ShopSection,
} from "@/lib/catalog/shop-db";
import { setStockLeft } from "@/lib/catalog/stock";
import { isDatabaseConfigured } from "@/lib/db";

function fail(error: string, status = 400) {
  return Response.json({ ok: false, error }, { status });
}

/** Owner: create or update a shop product (multipart form with photos). */
export async function POST(request: Request) {
  await requireOwner();
  if (!isDatabaseConfigured()) return fail("Database is not configured.", 500);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("Could not read the form. Try smaller photos.");
  }

  const existingId = String(form.get("id") ?? "").trim();
  const nameEn = String(form.get("nameEn") ?? "").trim().slice(0, 120);
  const descriptionEn = String(form.get("descriptionEn") ?? "").trim().slice(0, 4000);
  const section: ShopSection = form.get("section") === "postcard" ? "postcard" : "sticker";
  const price = Number(String(form.get("price") ?? "").replace(",", "."));
  const stockRaw = String(form.get("stock") ?? "").trim();
  const stock = stockRaw === "" ? null : Number(stockRaw);

  if (!nameEn) return fail("Add a product name.");
  if (!descriptionEn) return fail("Add a description.");
  if (!Number.isFinite(price) || price < 0.5 || price > 1000) {
    return fail("Price must be between CA$0.50 and CA$1,000.");
  }
  if (stock !== null && (!Number.isInteger(stock) || stock < 0 || stock > 9999)) {
    return fail("Stock must be a whole number (0–9999), or empty for unlimited.");
  }
  const amountCadCents = Math.round(price * 100);

  const files = form.getAll("images").filter((value): value is File => value instanceof File && value.size > 0);
  if (files.length > 8) return fail("Up to 8 photos.");
  for (const file of files) {
    if (!(SHOP_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      return fail("Photos must be JPEG, PNG or WebP.");
    }
    if (file.size > SHOP_IMAGE_MAX_BYTES) return fail("A photo is too large.");
  }

  const existing = existingId ? await getShopProductRow(existingId) : null;
  if (existingId && !existing) return fail("Product not found.", 404);
  if (!existing && files.length === 0) return fail("Add at least one photo.");

  const imageIds: string[] = [];
  for (const file of files) {
    imageIds.push(await insertShopImage(file.type, Buffer.from(await file.arrayBuffer())));
  }

  let id: string;
  if (existing) {
    id = existing.id;
    await updateShopProduct(id, {
      section,
      nameEn,
      descriptionEn,
      amountCadCents,
      imageIds: imageIds.length > 0 ? imageIds : undefined,
    });
  } else {
    id = await newShopProductId(nameEn);
    await insertShopProduct({
      id,
      section,
      nameEn,
      descriptionEn,
      amountCadCents,
      imageIds,
      active: true,
    });
  }
  await setStockLeft(id, stock);

  revalidatePath("/owner/catalog");
  return Response.json({ ok: true, id });
}
