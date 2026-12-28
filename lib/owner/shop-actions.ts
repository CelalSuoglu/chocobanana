"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth/session";
import { BUILT_IN_CLUB_ISSUES } from "@/lib/catalog/club-issues";
import { getBuiltInProduct, getCatalogProduct } from "@/lib/catalog/products";
import {
  getShopProductRow,
  listClubIssueRows,
  loadShopProducts,
  setShopProductActive,
  upsertClubIssue,
  upsertShopProduct,
} from "@/lib/catalog/shop-db";
import { clubIssueStockKey, setStockLeft } from "@/lib/catalog/stock";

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

/** Owner: show or hide a product (built-in or owner-added). */
export async function setProductActiveAction(formData: FormData): Promise<void> {
  await requireOwner();
  const productId = String(formData.get("productId") ?? "");
  const active = formData.get("active") === "1";
  if (!productId) return;
  const row = await getShopProductRow(productId);
  const builtIn = getBuiltInProduct(productId);
  if (!row && builtIn && builtIn.family === "sticker") {
    // First change to a built-in product: save its current details with it.
    await upsertShopProduct({
      id: builtIn.id,
      section: builtIn.section === "postcard" ? "postcard" : "sticker",
      nameEn: builtIn.nameEn,
      descriptionEn: builtIn.descriptionEn,
      amountCadCents: builtIn.amountCadCents,
      mediaUrls: [],
      active,
    });
  }
  await setShopProductActive(productId, active);
  revalidatePath("/owner/catalog");
}

/** Owner: show or hide a Mail Club issue (hidden issues are not sold). */
export async function setClubIssueActiveAction(formData: FormData): Promise<void> {
  await requireOwner();
  const slug = String(formData.get("slug") ?? "");
  const active = formData.get("active") === "1";
  const row = (await listClubIssueRows()).find((r) => r.slug === slug);
  const builtIn = BUILT_IN_CLUB_ISSUES.find((issue) => issue.slug === slug);
  if (row) {
    await upsertClubIssue({ ...row, active });
  } else if (builtIn) {
    await upsertClubIssue({
      slug,
      year: builtIn.year,
      month: builtIn.month,
      number: builtIn.number,
      titleEn: "",
      bodyEn: "",
      mediaUrls: [],
      active,
    });
  }
  revalidatePath("/owner/club");
}

/** Owner: envelopes left for new members starting with an issue (empty = unlimited, 0 = sold out). */
export async function saveIssueStockAction(formData: FormData): Promise<void> {
  await requireOwner();
  const slug = String(formData.get("slug") ?? "");
  const known =
    BUILT_IN_CLUB_ISSUES.some((issue) => issue.slug === slug) ||
    (await listClubIssueRows()).some((row) => row.slug === slug);
  if (!known) return;
  const raw = String(formData.get("stock") ?? "").trim();
  const value = raw === "" ? null : Number(raw);
  if (value !== null && (!Number.isInteger(value) || value < 0)) return;
  await setStockLeft(clubIssueStockKey(slug), value);
  revalidatePath("/owner/club");
}
