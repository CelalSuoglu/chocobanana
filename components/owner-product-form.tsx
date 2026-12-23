"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Initial = {
  id?: string;
  nameEn?: string;
  descriptionEn?: string;
  price?: string;
  section?: "sticker" | "postcard";
  stock?: string;
  imageSrcs?: string[];
};

/** Shrink a photo to at most 1600px and JPEG so uploads stay small. */
async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("encode"))), "image/jpeg", 0.86),
  );
}

export function OwnerProductForm({ initial = {} }: { initial?: Initial }) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>(initial.imageSrcs ?? []);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editing = Boolean(initial.id);

  return (
    <form
      className="mt-6 grid max-w-2xl gap-5"
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending) return;
        setPending(true);
        setError(null);
        try {
          const data = new FormData(event.currentTarget);
          data.delete("images");
          for (const file of files) {
            const blob = await shrinkPhoto(file);
            data.append("images", blob, file.name.replace(/\.[^.]+$/, "") + ".jpg");
          }
          const response = await fetch("/api/owner/products", { method: "POST", body: data });
          const result = (await response.json().catch(() => null)) as
            | { ok: true; id: string }
            | { ok: false; error: string }
            | null;
          if (!result || !result.ok) {
            setError(result && !result.ok ? result.error : "Could not save. Please try again.");
            return;
          }
          router.push("/owner/catalog");
          router.refresh();
        } catch {
          setError("Could not read a photo. Try a JPEG or PNG.");
        } finally {
          setPending(false);
        }
      }}
    >
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}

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
          <select name="section" defaultValue={initial.section ?? "sticker"} className="owner-input w-full">
            <option value="sticker">Sticker Sheets</option>
            <option value="postcard">Postcards</option>
          </select>
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium text-chocolate">Stock</span>
          <input name="stock" inputMode="numeric" defaultValue={initial.stock} className="owner-input w-full" placeholder="Empty = unlimited" />
        </label>
      </div>

      <div className="grid gap-1.5 text-sm">
        <span className="font-medium text-chocolate">
          Photos {editing ? "(choose new ones to replace all)" : ""}
        </span>
        <input
          type="file"
          name="images"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(event) => {
            const chosen = Array.from(event.currentTarget.files ?? []).slice(0, 8);
            setFiles(chosen);
            setPreviews(chosen.length > 0 ? chosen.map((file) => URL.createObjectURL(file)) : initial.imageSrcs ?? []);
          }}
        />
        <span className="text-xs text-chocolate-soft">The first photo is the cover. Up to 8.</span>
        {previews.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {previews.map((src, index) => (
              // eslint-disable-next-line @next/next/no-img-element -- local previews
              <img key={src} src={src} alt={`Photo ${index + 1}`} className="h-20 w-20 rounded-lg border border-line object-cover" />
            ))}
          </div>
        ) : null}
      </div>

      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      <div className="flex gap-3">
        <button type="submit" className="btn-primary btn-inline" disabled={pending} aria-busy={pending}>
          {pending ? "Saving…" : editing ? "Save changes" : "Add product"}
        </button>
        <button type="button" className="btn-secondary btn-inline" onClick={() => router.push("/owner/catalog")}>
          Cancel
        </button>
      </div>
    </form>
  );
}
