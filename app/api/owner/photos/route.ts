import { requireOwner } from "@/lib/auth/session";
import {
  insertShopImage,
  SHOP_IMAGE_MAX_BYTES,
  SHOP_IMAGE_TYPES,
  shopImageSrc,
} from "@/lib/catalog/shop-db";
import { isDatabaseConfigured } from "@/lib/db";

/** Owner: upload one photo (already resized in the browser). Returns its URL. */
export async function POST(request: Request) {
  await requireOwner();
  if (!isDatabaseConfigured()) {
    return Response.json({ ok: false, error: "Database is not configured." }, { status: 500 });
  }
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ ok: false, error: "No photo received." }, { status: 400 });
  }
  if (!(SHOP_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return Response.json({ ok: false, error: "Photos must be JPEG, PNG or WebP." }, { status: 400 });
  }
  if (file.size > SHOP_IMAGE_MAX_BYTES) {
    return Response.json({ ok: false, error: "This photo is too large." }, { status: 400 });
  }
  const id = await insertShopImage(file.type, Buffer.from(await file.arrayBuffer()));
  return Response.json({ ok: true, url: shopImageSrc(id) });
}
