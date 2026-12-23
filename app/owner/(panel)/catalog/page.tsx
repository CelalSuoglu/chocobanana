import Link from "next/link";
import {
  allCatalogProducts,
  getBuiltInProduct,
  LOW_STOCK_THRESHOLD,
} from "@/lib/catalog/products";
import { listShopProductRows, loadShopProducts } from "@/lib/catalog/shop-db";
import { getStockLevels } from "@/lib/catalog/stock";
import { saveStockAction, setProductActiveAction } from "@/lib/owner/shop-actions";

export const dynamic = "force-dynamic";

function formatCad(cents: number): string {
  return `CA$${(cents / 100).toFixed(2)}`;
}

function StockForm({ productId, left }: { productId: string; left: number | undefined }) {
  return (
    <form action={saveStockAction} className="flex items-center gap-2">
      <input type="hidden" name="productId" value={productId} />
      <input
        name="stock"
        inputMode="numeric"
        defaultValue={left === undefined ? "" : String(left)}
        placeholder="∞"
        aria-label="Pieces left"
        className="owner-input w-20 text-center"
      />
      <button type="submit" className="btn-secondary btn-inline !px-3 !py-1.5 text-xs">
        Save
      </button>
    </form>
  );
}

export default async function OwnerCatalogPage() {
  await loadShopProducts();
  const rows = await listShopProductRows();
  const hidden = new Set(rows.filter((row) => !row.active).map((row) => row.id));
  const stock = await getStockLevels();
  const products = allCatalogProducts().filter(
    (product) => product.family === "sticker" && (product.purchasable || hidden.has(product.id)),
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Products &amp; stock</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-chocolate-soft">
            Stock goes down by itself when an order is paid. Type a number and press Save to
            restock or correct it; leave it empty for unlimited. Customers see &ldquo;Only N
            left&rdquo; from {LOW_STOCK_THRESHOLD} pieces down, and &ldquo;Sold out&rdquo; at 0.
            Edit changes the name, text, price, photos and videos.
          </p>
        </div>
        <Link href="/owner/catalog/new" className="btn-primary btn-inline">
          Add product
        </Link>
      </div>

      <ul className="mt-8 grid gap-3">
        {products.map((product) => {
          const left = stock.get(product.id);
          const isHidden = hidden.has(product.id);
          return (
            <li key={product.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-paper p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- small owner thumbnail */}
              <img src={product.imageSrc} alt="" className="h-16 w-16 rounded-lg object-cover" />
              <div className="min-w-[180px] flex-1">
                <p className="font-medium text-chocolate">
                  {product.nameEn}
                  {isHidden ? (
                    <span className="ms-2 rounded-full bg-line px-2 py-0.5 text-xs text-chocolate-soft">Hidden</span>
                  ) : null}
                </p>
                <p className="text-xs text-chocolate-soft">
                  {product.section === "postcard" ? "Postcards" : "Sticker Sheets"} · {formatCad(product.amountCadCents)}
                  {left === 0 ? " · Sold out" : left !== undefined && left <= LOW_STOCK_THRESHOLD ? ` · Only ${left} left` : ""}
                  {getBuiltInProduct(product.id) ? "" : " · added in panel"}
                </p>
              </div>
              <StockForm productId={product.id} left={left} />
              <div className="flex items-center gap-2">
                <Link href={`/owner/catalog/${product.id}`} className="btn-secondary btn-inline !px-3 !py-1.5 text-xs">
                  Edit
                </Link>
                <form action={setProductActiveAction}>
                  <input type="hidden" name="productId" value={product.id} />
                  <input type="hidden" name="active" value={isHidden ? "1" : "0"} />
                  <button type="submit" className="btn-secondary btn-inline !px-3 !py-1.5 text-xs">
                    {isHidden ? "Show" : "Hide"}
                  </button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
