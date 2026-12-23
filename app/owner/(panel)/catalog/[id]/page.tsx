import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerProductForm } from "@/components/owner-product-form";
import { getBuiltInProduct } from "@/lib/catalog/products";
import { getShopProductRow, mediaForEditing } from "@/lib/catalog/shop-db";
import { getStockLeft } from "@/lib/catalog/stock";

export const dynamic = "force-dynamic";

export default async function OwnerEditProductPage({ params }: PageProps<"/owner/catalog/[id]">) {
  const { id } = await params;
  const row = await getShopProductRow(id);
  const builtIn = getBuiltInProduct(id);
  if (!row && (!builtIn || builtIn.family !== "sticker")) notFound();
  const left = await getStockLeft(id);
  const name = row?.nameEn ?? builtIn!.nameEn;
  const cents = row?.amountCadCents ?? builtIn!.amountCadCents;

  return (
    <div>
      <Link href="/owner/catalog" className="text-sm text-chocolate-soft hover:text-pink-deep">
        ← Products &amp; stock
      </Link>
      <h1 className="page-title mt-3">Edit {name}</h1>
      <OwnerProductForm
        initial={{
          id,
          nameEn: name,
          descriptionEn: row?.descriptionEn ?? builtIn!.descriptionEn,
          price: (cents / 100).toFixed(2),
          section: row?.section ?? (builtIn?.section === "postcard" ? "postcard" : "sticker"),
          stock: left === undefined ? "" : String(left),
          media: mediaForEditing(row, id),
          builtIn: Boolean(builtIn),
        }}
      />
    </div>
  );
}
