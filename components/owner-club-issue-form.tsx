"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { OwnerMediaField } from "@/components/owner-media-field";

type Initial = {
  slug?: string;
  monthLabel?: string;
  number?: number;
  titleEn?: string;
  bodyEn?: string;
  media?: string[];
  builtIn?: boolean;
  /** Envelopes left ("" = unlimited, "0" = sold out). */
  stock?: string;
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function OwnerClubIssueForm({
  initial = {},
  suggested,
}: {
  initial?: Initial;
  suggested?: { year: number; month: number; number: number };
}) {
  const router = useRouter();
  const [media, setMedia] = useState<string[]>(initial.media ?? []);
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editing = Boolean(initial.slug);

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
          const response = await fetch("/api/owner/club-issues", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              slug: initial.slug,
              year: form.get("year"),
              month: form.get("month"),
              number: form.get("number"),
              titleEn: form.get("titleEn"),
              bodyEn: form.get("bodyEn"),
              stock: form.get("stock"),
              media,
            }),
          });
          const result = (await response.json().catch(() => null)) as { ok: boolean; error?: string } | null;
          if (!result?.ok) {
            setError(result?.error ?? "Could not save. Please try again.");
            return;
          }
          router.push("/owner/club");
          router.refresh();
        } finally {
          setPending(false);
        }
      }}
    >
      <div className="grid gap-5 sm:grid-cols-3">
        {editing ? (
          <div className="grid gap-1.5 text-sm sm:col-span-2">
            <span className="font-medium text-chocolate">Month</span>
            <p className="py-2 text-chocolate">{initial.monthLabel}</p>
          </div>
        ) : (
          <>
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium text-chocolate">Month</span>
              <select name="month" defaultValue={suggested?.month} className="owner-input w-full">
                {MONTHS.map((name, i) => (
                  <option key={name} value={i + 1}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium text-chocolate">Year</span>
              <input name="year" inputMode="numeric" defaultValue={suggested?.year} className="owner-input w-full" />
            </label>
          </>
        )}
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium text-chocolate">Issue number (01, 02…)</span>
          <input name="number" inputMode="numeric" required defaultValue={initial.number ?? suggested?.number} className="owner-input w-full" />
        </label>
      </div>

      <label className="grid max-w-xs gap-1.5 text-sm">
        <span className="font-medium text-chocolate">Envelopes left</span>
        <input name="stock" inputMode="numeric" defaultValue={initial.stock ?? ""} className="owner-input w-full" placeholder="Empty = unlimited" />
        <span className="text-xs text-chocolate-soft">
          Type 0 to show &ldquo;Sold out&rdquo;. Leave empty for unlimited. It goes down by one
          for each package sold.
        </span>
      </label>

      <label className="grid gap-1.5 text-sm">
        <span className="font-medium text-chocolate">Title</span>
        <input
          name="titleEn"
          defaultValue={initial.titleEn}
          required={!initial.builtIn}
          className="owner-input w-full"
          placeholder="Inside the February envelope"
        />
      </label>

      <label className="grid gap-1.5 text-sm">
        <span className="font-medium text-chocolate">What is inside</span>
        <textarea
          name="bodyEn"
          rows={5}
          defaultValue={initial.bodyEn}
          required={!initial.builtIn}
          className="owner-input w-full"
          placeholder="A letter from Didem & Winnie, a postcard, two sticker sheets…"
        />
        {initial.builtIn ? (
          <span className="text-xs text-chocolate-soft">
            Leave title and text empty to keep the current translated text in every language.
          </span>
        ) : (
          <span className="text-xs text-chocolate-soft">Written in English; shown in every language.</span>
        )}
      </label>

      <OwnerMediaField value={media} onChange={setMedia} onBusyChange={setUploading} />

      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      <div className="flex gap-3">
        <button type="submit" className="btn-primary btn-inline" disabled={pending || uploading} aria-busy={pending}>
          {pending ? "Saving…" : editing ? "Save changes" : "Add issue"}
        </button>
        <button type="button" className="btn-secondary btn-inline" onClick={() => router.push("/owner/club")}>
          Cancel
        </button>
      </div>
    </form>
  );
}
