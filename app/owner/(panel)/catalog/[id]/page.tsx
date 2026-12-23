import Link from "next/link";
import { notFound } from "next/navigation";
import { OwnerProductForm } from "@/components/owner-product-form";
import { getShopProductRow, shopImageSrc } from "@/lib/catalog/shop-db";
import { getStockLeft } from "@/lib/catalog/stock";

export const dynamic = "force-dynamic";

export default async function OwnerEditProductPage({ params }: PageProps<"/owner/catalog/[id]">) {
  const { id } = await params;
  const row = await getShopProductRow(id);
  if (!row) notFound();
  const left = await getStockLeft(id);

  return (
    <div>
      <Link href="/owner/catalog" className="text-sm text-chocolate-soft hover:text-pink-deep">
        ← Products &amp; stock
      </Link>
      <h1 className="page-title mt-3">Edit {row.nameEn}</h1>
      <OwnerProductForm
        initial={{
          id: row.id,
          nameEn: row.nameEn,
          descriptionEn: row.descriptionEn,
          price: (row.amountCadCents / 100).toFixed(2),
          section: row.section,
          stock: left === undefined ? "" : String(left),
          imageSrcs: row.imageIds.map(shopImageSrc),
        }}
      />
    </div>
  );
}
