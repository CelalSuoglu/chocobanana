import { baseCurrency } from "@/lib/currency/config";
import {
  SNAIL_MAIL_REGIONS,
  SNAIL_MAIL_TERMS,
  parseSnailMailProductId,
  snailMailPriceCadCents,
  snailMailProductId,
  snailMailRegionLabel,
  snailMailTermLabel,
  type SnailMailRegion,
  type SnailMailTerm,
} from "@/lib/catalog/snail-mail";
import { stickerSheetListings } from "@/lib/catalog/sticker-sheets";
import { postcardListings } from "@/lib/catalog/postcards";
import { getClubIssueByStartKey, issueMonthLabel } from "@/lib/catalog/club-issues";

/**
 * Payment kind differences (do not assume one model for the whole shop):
 *
 * one_time  → Checkout Session `mode: "payment"`
 *             Price has no `recurring`
 *             Webhook focus: `checkout.session.completed` (+ optional payment_intent.*)
 *             Adaptive Pricing: broad local methods when eligible
 *
 * subscription → Checkout Session `mode: "subscription"`
 *                Price includes `recurring: { interval }`
 *                Webhook focus: `checkout.session.completed` plus later
 *                `customer.subscription.*` / `invoice.paid` for renewals
 *                Adaptive Pricing (cross-border): cards / Link / Apple Pay / Google Pay only
 */

export type ProductKind = "one_time" | "subscription";

export type CatalogProduct = {
  /** Stable server id — never trust client amounts */
  id: string;
  /** Admin / Stripe English name */
  nameEn: string;
  descriptionEn: string;
  /** Maps to homepage shop translation key when present */
  shopKey?:
    | "letterSets"
    | "stickerSheets"
    | "sealingTouches"
    | "keepsakeNotes";
  kind: ProductKind;
  /** Source of truth for Checkout `unit_amount` */
  amountCadCents: number;
  currency: typeof baseCurrency;
  /** Public image path under /public */
  imageSrc: string;
  /** Extra photos for the product gallery. */
  moreImages?: string[];
  /** Ordered photos and videos for the gallery; wins over imageSrc + moreImages. */
  media?: string[];
  /** Pieces left (hand-set). Caps the quantity per order. */
  stockLeft?: number;
  /** Only for kind === "subscription" */
  interval?: "month";
  /** Offered in checkout when payments mode allows */
  purchasable: boolean;
  /** Allowed in the shopping cart */
  cartEligible: boolean;
  /**
   * sticker — one-time sheet, not a club membership
   * snail_mail — one prepaid club package
   * stationery — other one-time shop goods
   */
  family: "sticker" | "snail_mail" | "stationery";
  /**
   * Storefront section for one-time paper goods that ship like sticker
   * sheets (family "sticker"): "postcard" items live under /postcards.
   */
  section?: "sticker" | "postcard";
  /** Prepaid Snail Mail Club package. Price comes only from the CAD table. */
  snailMail?: {
    termMonths: SnailMailTerm;
    region: SnailMailRegion;
  };
};

/**
 * Server-side catalog. Amounts are CAD cents only.
 * Replace with CMS / admin DB later; keep the same id + amount contract.
 */
const stationeryProducts: CatalogProduct[] = [
  {
    id: "letter-sets",
    shopKey: "letterSets",
    nameEn: "Letter Sets",
    descriptionEn: "Soft paper letter set for kind notes.",
    kind: "one_time",
    amountCadCents: 1800,
    currency: baseCurrency,
    imageSrc: "/logo.jpg",
    // Placeholder goods (no real photo or final price): hidden until real.
    purchasable: false,
    cartEligible: true,
    family: "stationery",
  },
  {
    id: "sealing-touches",
    shopKey: "sealingTouches",
    nameEn: "Sealing Touches",
    descriptionEn: "Wax seal and ribbon finishing kit.",
    kind: "one_time",
    amountCadCents: 2200,
    currency: baseCurrency,
    imageSrc: "/logo.jpg",
    // Placeholder goods (no real photo or final price): hidden until real.
    purchasable: false,
    cartEligible: true,
    family: "stationery",
  },
  {
    id: "keepsake-notes",
    shopKey: "keepsakeNotes",
    nameEn: "Keepsake Notes",
    descriptionEn: "Small cards for letters and desks.",
    kind: "one_time",
    amountCadCents: 1000,
    currency: baseCurrency,
    imageSrc: "/logo.jpg",
    // Placeholder goods (no real photo or final price): hidden until real.
    purchasable: false,
    cartEligible: true,
    family: "stationery",
  },
];

const paperProduct = (section: "sticker" | "postcard") =>
  (sheet: (typeof stickerSheetListings)[number]): CatalogProduct => ({
    id: sheet.id,
    nameEn: sheet.nameEn,
    descriptionEn: sheet.descriptionEn,
    kind: "one_time",
    amountCadCents: sheet.amountCadCents,
    currency: baseCurrency,
    imageSrc: sheet.imageSrc,
    moreImages: sheet.moreImages,
    stockLeft: sheet.stockLeft,
    purchasable: true,
    cartEligible: true,
    family: "sticker",
    section,
  });

const postcardProducts: CatalogProduct[] = postcardListings.map(paperProduct("postcard"));

const stickerProducts: CatalogProduct[] = stickerSheetListings.map((sheet) => ({
  id: sheet.id,
  nameEn: sheet.nameEn,
  descriptionEn: sheet.descriptionEn,
  kind: "one_time" as const,
  amountCadCents: sheet.amountCadCents,
  currency: baseCurrency,
  imageSrc: sheet.imageSrc,
  moreImages: sheet.moreImages,
  stockLeft: sheet.stockLeft,
  purchasable: true,
  cartEligible: true,
  family: "sticker" as const,
  section: "sticker" as const,
}));

function snailMailProduct(
  term: SnailMailTerm,
  region: SnailMailRegion,
  start: { key: string; label: string; purchasable: boolean } | null,
): CatalogProduct {
  return {
    id: snailMailProductId(term, region, start?.key ?? null),
    nameEn: `Snail Mail Club — ${snailMailTermLabel(term)} — ${snailMailRegionLabel(region)}${start ? ` — starts ${start.label}` : ""}`,
    descriptionEn: `${term} envelope${term === 1 ? "" : "s"}, one each month${start ? `, starting with the ${start.label} envelope` : ""}. Standard postage is included. Paid once and does not renew.`,
    kind: "one_time",
    amountCadCents: snailMailPriceCadCents(region, term),
    currency: baseCurrency,
    imageSrc: "/logo.jpg",
    purchasable: start?.purchasable ?? true,
    cartEligible: true,
    family: "snail_mail",
    snailMail: { termMonths: term, region },
  };
}

/** Packages with no fixed start (older carts). Issue packages are built on lookup. */
const snailMailProducts: CatalogProduct[] = SNAIL_MAIL_TERMS.flatMap((term) =>
  SNAIL_MAIL_REGIONS.map((region) => snailMailProduct(term, region, null)),
);

/** A package that starts with a Mail Club issue (built-in or owner-added). */
function issueSnailMailProduct(id: string): CatalogProduct | undefined {
  const parsed = parseSnailMailProductId(id);
  if (!parsed?.startKey) return undefined;
  const issue = getClubIssueByStartKey(parsed.startKey);
  if (!issue) return undefined;
  return snailMailProduct(parsed.term, parsed.region, {
    key: parsed.startKey,
    label: issueMonthLabel(issue),
    purchasable: !issue.hidden,
  });
}

export const catalogProducts: readonly CatalogProduct[] = [
  ...stationeryProducts,
  ...stickerProducts,
  ...postcardProducts,
  ...snailMailProducts,
];

/**
 * Products the owner added in the owner panel (stored in the database).
 * Filled on the server by loadShopProducts() and in the browser by
 * <CatalogRegistry>, so the same lookups work everywhere.
 */
let dynamicProducts: CatalogProduct[] = [];
/** Live pieces left (browser copy), productId → count. */
let liveStock: Record<string, number> = {};

export function setDynamicProducts(products: CatalogProduct[]): void {
  dynamicProducts = products;
}

export function setLiveStock(stock: Record<string, number>): void {
  liveStock = stock;
}

/** Built-in products (with owner edits applied) plus owner-added products. */
export function allCatalogProducts(): CatalogProduct[] {
  const overridden = new Set(dynamicProducts.map((product) => product.id));
  return [...catalogProducts.filter((product) => !overridden.has(product.id)), ...dynamicProducts];
}

export function getCatalogProduct(id: string): CatalogProduct | undefined {
  return (
    dynamicProducts.find((product) => product.id === id) ??
    catalogProducts.find((product) => product.id === id) ??
    issueSnailMailProduct(id)
  );
}

/** The built-in (code) version of a product, ignoring owner edits. */
export function getBuiltInProduct(id: string): CatalogProduct | undefined {
  return catalogProducts.find((product) => product.id === id);
}

/** Gallery list: photos and videos in order. */
export function productMedia(product: CatalogProduct): string[] {
  return product.media && product.media.length > 0
    ? product.media
    : [product.imageSrc, ...(product.moreImages ?? [])];
}

export function getPurchasableProducts(): CatalogProduct[] {
  return allCatalogProducts().filter((product) => product.purchasable);
}

export function getCartEligibleProducts(): CatalogProduct[] {
  return allCatalogProducts().filter(
    (product) =>
      product.purchasable &&
      product.cartEligible &&
      product.family === "stationery",
  );
}

export function getStickerSheetProducts(): CatalogProduct[] {
  return allCatalogProducts().filter(
    (product) =>
      product.purchasable && product.family === "sticker" && product.section !== "postcard",
  );
}

export function getPostcardProducts(): CatalogProduct[] {
  return allCatalogProducts().filter(
    (product) => product.purchasable && product.section === "postcard",
  );
}

export function isPostcard(product: CatalogProduct): boolean {
  return product.section === "postcard";
}

/** 10% reward codes apply to one-time sticker sheets, club packages, and shop goods. */
export function isRewardDiscountProduct(product: CatalogProduct): boolean {
  return (
    product.purchasable &&
    product.kind === "one_time" &&
    (product.family === "sticker" ||
      product.family === "snail_mail" ||
      product.family === "stationery")
  );
}

/** Most a customer can put in one order. */
export function maxOrderQuantity(product: CatalogProduct): number {
  const left = liveStock[product.id] ?? product.stockLeft;
  return Math.max(0, Math.min(99, left ?? 99));
}

/** "Only N left" shows from this many pieces down. */
export const LOW_STOCK_THRESHOLD = 5;
