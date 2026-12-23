"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth/session";
import { getCatalogProduct } from "@/lib/catalog/products";
import { loadShopProducts, setShopProductActive } from "@/lib/catalog/shop-db";
import { setStockLeft } from "@/lib/catalog/stock";

/** Owner: set pieces left for any shop item (empty = unlimited). */
export async function saveStockAction(formData: FormData): Promise<void> {
  await requireOwner();
  await loadShopProducts();
  const productId = String(formData.get("productId") ?? "");
  const product = getCatalogProduct(productId);
  if (!product || product.family === "snail_mail") return;
  const raw = String(formData.get("stock") ?? "").trim();
  const value = raw === "" ? null : Number(raw);
  if (value !== null && (!Number.isInteger(value) || value < 0)) return;
  await setStockLeft(productId, value);
  revalidatePath("/owner/catalog");
}

/** Owner: show or hide a product added in the owner panel. */
export async function setProductActiveAction(formData: FormData): Promise<void> {
  await requireOwner();
  const productId = String(formData.get("productId") ?? "");
  const active = formData.get("active") === "1";
  if (!productId) return;
  await setShopProductActive(productId, active);
  revalidatePath("/owner/catalog");
}
