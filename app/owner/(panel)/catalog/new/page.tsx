import Link from "next/link";
import { OwnerProductForm } from "@/components/owner-product-form";

export default function OwnerNewProductPage() {
  return (
    <div>
      <Link href="/owner/catalog" className="text-sm text-chocolate-soft hover:text-pink-deep">
        ← Products &amp; stock
      </Link>
      <h1 className="page-title mt-3">Add product</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-chocolate-soft">
        It appears on the site right after saving. Add 2–3 photos and a video if you like; the first photo is the cover. Postage is added at checkout like sticker
        sheets (CA$1 Canada, CA$2 USA, CA$3 elsewhere, per item).
      </p>
      <OwnerProductForm />
    </div>
  );
}
