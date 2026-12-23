import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGallery } from "@/components/product-gallery";
import { StickerAddToCart } from "@/components/sticker-add-to-cart";
import {
  getCatalogProduct,
  getStickerSheetProducts, LOW_STOCK_THRESHOLD,
} from "@/lib/catalog/products";
import { baseCurrency, formatCatalogPrice } from "@/lib/currency/config";
import { isLocale, locales } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { hrefFor } from "@/lib/nav";
import { getStockLeft } from "@/lib/catalog/stock";
import { loadShopProducts } from "@/lib/catalog/shop-db";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return getStickerSheetProducts().flatMap((product) =>
    locales.map((locale) => ({ locale, productId: product.id })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; productId: string }>;
}): Promise<Metadata> {
  const { locale: raw, productId } = await params;
  await loadShopProducts();
  if (!isLocale(raw)) return {};
  const product = getCatalogProduct(productId);
  if (!product || product.family !== "sticker" || product.section === "postcard") return {};
  return { title: product.nameEn };
}

export default async function StickerSheetProductPage({
  params,
}: PageProps<"/[locale]/sticker-sheets/[productId]">) {
  const { locale: raw, productId } = await params;
  await loadShopProducts();
  if (!isLocale(raw)) notFound();
  const product = getCatalogProduct(productId);
  if (!product || product.family !== "sticker" || product.section === "postcard" || !product.purchasable) {
    notFound();
  }

  const dict = await getDictionary(raw);
  const left = await getStockLeft(product.id);
  const priced = formatCatalogPrice({
    amountCadCents: product.amountCadCents,
    locale: raw,
    preferredCurrency: baseCurrency,
  });

  return (
    <main className="section-pad mx-auto w-full max-w-5xl flex-1 py-8 md:py-12">
      <nav aria-label="Breadcrumb" className="text-sm text-chocolate-soft">
        <Link href={hrefFor(raw, "")} className="hover:text-pink-deep">
          {dict.nav.home}
        </Link>
        <span aria-hidden="true" className="px-2 text-pink/70">
          /
        </span>
        <Link href={hrefFor(raw, "/sticker-sheets")} className="hover:text-pink-deep">
          {dict.stickerSheets.title}
        </Link>
        <span aria-hidden="true" className="px-2 text-pink/70">
          /
        </span>
        <span className="text-chocolate">{product.nameEn}</span>
      </nav>

      <div className="mt-6 grid items-start gap-8 md:grid-cols-2">
        <ProductGallery
          images={[product.imageSrc, ...(product.moreImages ?? [])]}
          alt={product.nameEn}
        />
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-chocolate-soft">
            {dict.cart.lineSticker}
          </p>
          <h1 className="page-title mt-2">{product.nameEn}</h1>
          <p className="mt-4 font-serif text-3xl text-chocolate">{priced.primary}</p>
          {left !== undefined && left <= LOW_STOCK_THRESHOLD ? (
            <p className="mt-2 inline-block rounded-full bg-pink/25 px-3 py-1 text-sm font-medium text-pink-deep">
              {left === 0
                ? dict.stickerSheets.soldOut
                : dict.stickerSheets.onlyLeft.replace("{n}", String(left))}
            </p>
          ) : null}
          <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-chocolate-soft">
            {product.descriptionEn}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-chocolate-soft">
            {dict.stickerSheets.intro}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-chocolate-soft">
            {dict.stickerSheets.postageNote}
          </p>
          {left === 0 ? null : (
          <StickerAddToCart
            productId={product.id}
            label={dict.cart.addToCart}
            addedLabel={dict.cart.addedToast}
            quantityLabel={dict.stickerSheets.quantity}
            decreaseLabel={dict.stickerSheets.decrease}
            increaseLabel={dict.stickerSheets.increase}
            max={left}
          />
          )}
        </div>
      </div>
    </main>
  );
}
