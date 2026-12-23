"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { OwnerMediaField } from "@/components/owner-media-field";

type Initial = {
  id?: string;
  nameEn?: string;
  descriptionEn?: string;
  price?: string;
  section?: "sticker" | "postcard";
  stock?: string;
  media?: string[];
  /** Built-in product: section is fixed. */
  builtIn?: boolean;
};

export function OwnerProductForm({ initial = {} }: { initial?: Initial }) {
  const router = useRouter();
  const [media, setMedia] = useState<string[]>(initial.media ?? []);
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editing = Boolean(initial.id);

  return (
    <form
      className="mt-6 grid max-w-3xl gap-5"
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending || uploading) return;
        setPending(true);
        setError(null);
        const form = new FormData(event.currentTarget);
        try {
          const response = await fetch("/api/owner/products", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: initial.id,
              nameEn: form.get("nameEn"),
              descriptionEn: form.get("descriptionEn"),
              price: form.get("price"),
              section: form.get("section"),
              stock: form.get("stock"),
              media,
            }),
          });
          const result = (await response.json().catch(() => null)) as { ok: boolean; error?: string } | null;
          if (!result?.ok) {
            setError(result?.error ?? "Could not save. Please try again.");
            return;
          }
          router.push("/owner/catalog");
          router.refresh();
        } finally {
          setPending(false);
        }
      }}
    >
      <label className="grid gap-1.5 text-sm">
        <span className="font-medium text-chocolate">Product name</span>
        <input name="nameEn" required defaultValue={initial.nameEn} className="owner-input w-full" placeholder="Fish Market Sticker Pack" />
      </label>

      <label className="grid gap-1.5 text-sm">
        <span className="font-medium text-chocolate">Description</span>
        <textarea name="descriptionEn" required rows={6} defaultValue={initial.descriptionEn} className="owner-input w-full" />
      </label>

      <div className="grid gap-5 sm:grid-cols-3">
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium text-chocolate">Price (CA$)</span>
          <input name="price" required inputMode="decimal" defaultValue={initial.price} className="owner-input w-full" placeholder="5.00" />
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium text-chocolate">Section</span>
          <select name="section" defaultValue={initial.section ?? "sticker"} disabled={initial.builtIn} className="owner-input w-full">
            <option value="sticker">Sticker Sheets</option>
            <option value="postcard">Postcards</option>
          </select>
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium text-chocolate">Stock</span>
          <input name="stock" inputMode="numeric" defaultValue={initial.stock} className="owner-input w-full" placeholder="Empty = unlimited" />
        </label>
      </div>

      <OwnerMediaField value={media} onChange={setMedia} onBusyChange={setUploading} />

      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      <div className="flex gap-3">
        <button type="submit" className="btn-primary btn-inline" disabled={pending || uploading} aria-busy={pending}>
          {pending ? "Saving…" : editing ? "Save changes" : "Add product"}
        </button>
        <button type="button" className="btn-secondary btn-inline" onClick={() => router.push("/owner/catalog")}>
          Cancel
        </button>
      </div>
    </form>
  );
}
