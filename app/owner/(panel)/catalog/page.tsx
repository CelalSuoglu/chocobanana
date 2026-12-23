import Image from "next/image";
import Link from "next/link";
import { listShopProductRows, shopImageSrc } from "@/lib/catalog/shop-db";
import { getStockLevels } from "@/lib/catalog/stock";
import { catalogProducts, LOW_STOCK_THRESHOLD } from "@/lib/catalog/products";
import { saveStockAction, setProductActiveAction } from "@/lib/owner/shop-actions";

export const dynamic = "force-dynamic";

function formatCadForOwner(cents: number): string {
  return `CA$${(cents / 100).toFixed(2)}`;
}

type Row = {
  id: string;
  name: string;
  section: string;
  price: number;
  image: string;
  active: boolean;
  ownerAdded: boolean;
};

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
  const shopRows = await listShopProductRows();
  const stock = await getStockLevels();

  const rows: Row[] = [
    ...catalogProducts
      .filter((product) => product.purchasable && product.family === "sticker")
      .map((product) => ({
        id: product.id,
        name: product.nameEn,
        section: product.section === "postcard" ? "Postcards" : "Sticker Sheets",
        price: product.amountCadCents,
        image: product.imageSrc,
        active: true,
        ownerAdded: false,
      })),
    ...shopRows.map((row) => ({
      id: row.id,
      name: row.nameEn,
      section: row.section === "postcard" ? "Postcards" : "Sticker Sheets",
      price: row.amountCadCents,
      image: row.imageIds[0] ? shopImageSrc(row.imageIds[0]) : "/logo.jpg",
      active: row.active,
      ownerAdded: true,
    })),
  ];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Products &amp; stock</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-chocolate-soft">
            Stock goes down by itself when an order is paid. Type a number and press Save to
            restock or correct it; leave it empty for unlimited. Customers see &ldquo;Only N
            left&rdquo; from {LOW_STOCK_THRESHOLD} pieces down, and &ldquo;Sold out&rdquo; at 0.
          </p>
        </div>
        <Link href="/owner/catalog/new" className="btn-primary btn-inline">
          Add product
        </Link>
      </div>

      <ul className="mt-8 grid gap-3">
        {rows.map((row) => {
          const left = stock.get(row.id);
          return (
            <li key={row.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-paper p-3">
              <Image
                src={row.image}
                alt=""
                width={64}
                height={64}
                className="h-16 w-16 rounded-lg object-cover"
              />
              <div className="min-w-[180px] flex-1">
                <p className="font-medium text-chocolate">
                  {row.name}
                  {!row.active ? (
                    <span className="ms-2 rounded-full bg-line px-2 py-0.5 text-xs text-chocolate-soft">Hidden</span>
                  ) : null}
                </p>
                <p className="text-xs text-chocolate-soft">
                  {row.section} · {formatCadForOwner(row.price)}
                  {left === 0 ? " · Sold out" : left !== undefined && left <= LOW_STOCK_THRESHOLD ? ` · Only ${left} left` : ""}
                </p>
              </div>
              <StockForm productId={row.id} left={left} />
              {row.ownerAdded ? (
                <div className="flex items-center gap-2">
                  <Link href={`/owner/catalog/${row.id}`} className="btn-secondary btn-inline !px-3 !py-1.5 text-xs">
                    Edit
                  </Link>
                  <form action={setProductActiveAction}>
                    <input type="hidden" name="productId" value={row.id} />
                    <input type="hidden" name="active" value={row.active ? "0" : "1"} />
                    <button type="submit" className="btn-secondary btn-inline !px-3 !py-1.5 text-xs">
                      {row.active ? "Hide" : "Show"}
                    </button>
                  </form>
                </div>
              ) : (
                <span className="text-xs text-chocolate-soft">Built-in</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
