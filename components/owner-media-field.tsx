"use client";

import { upload } from "@vercel/blob/client";
import { useState } from "react";
import { isVideoUrl } from "@/lib/media";

/** Shrink a photo to at most 1600px JPEG so uploads stay small. */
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

async function uploadPhoto(file: File): Promise<string> {
  const data = new FormData();
  data.append("file", await shrinkPhoto(file), "photo.jpg");
  const response = await fetch("/api/owner/photos", { method: "POST", body: data });
  const result = (await response.json().catch(() => null)) as { ok: boolean; url?: string; error?: string } | null;
  if (!result?.ok || !result.url) throw new Error(result?.error ?? "Photo upload failed.");
  return result.url;
}

const MAX_ITEMS = 12;

/**
 * Ordered photos and videos. The first photo is the cover on shop cards.
 * Photos go to the database; videos go straight to Vercel Blob.
 */
export function OwnerMediaField({
  value,
  onChange,
  onBusyChange,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function setBusy(busy: boolean, message: string | null = null) {
    setStatus(message);
    onBusyChange?.(busy);
  }

  function move(index: number, by: number) {
    const next = [...value];
    const target = index + by;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  async function addPhotos(files: File[]) {
    setError(null);
    const room = MAX_ITEMS - value.length;
    const list = files.slice(0, room);
    const added: string[] = [];
    try {
      for (const [i, file] of list.entries()) {
        setBusy(true, `Uploading photo ${i + 1} of ${list.length}…`);
        added.push(await uploadPhoto(file));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Photo upload failed.");
    } finally {
      if (added.length > 0) onChange([...value, ...added]);
      setBusy(false);
    }
  }

  async function addVideo(file: File) {
    setError(null);
    if (value.length >= MAX_ITEMS) return;
    try {
      setBusy(true, "Uploading video… 0%");
      const ext = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "");
      const blob = await upload(`videos/video.${ext || "mp4"}`, file, {
        access: "public",
        handleUploadUrl: "/api/owner/videos",
        multipart: file.size > 20 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => setStatus(`Uploading video… ${Math.round(percentage)}%`),
      });
      onChange([...value, blob.url]);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? `Video upload failed: ${err.message}`
          : "Video upload failed. Is Vercel Blob connected to the project?",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-2 text-sm">
      <span className="font-medium text-chocolate">Photos &amp; videos</span>
      <span className="text-xs text-chocolate-soft">
        The first photo is the cover. Use the arrows to change the order. Up to {MAX_ITEMS}.
      </span>

      {value.length > 0 ? (
        <ul className="mt-1 flex flex-wrap gap-3">
          {value.map((url, index) => (
            <li key={url} className="w-28 rounded-xl border border-line bg-paper p-1.5">
              {isVideoUrl(url) ? (
                <video src={url} muted playsInline preload="metadata" className="h-24 w-full rounded-lg bg-black object-cover" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- owner preview
                <img src={url} alt={`Photo ${index + 1}`} className="h-24 w-full rounded-lg object-cover" />
              )}
              <div className="mt-1 flex items-center justify-between text-xs">
                <button type="button" aria-label="Move left" onClick={() => move(index, -1)} disabled={index === 0} className="px-1.5 disabled:opacity-30">
                  ←
                </button>
                <span className="text-chocolate-soft">{index === 0 ? "Cover" : isVideoUrl(url) ? "Video" : index + 1}</span>
                <button type="button" aria-label="Move right" onClick={() => move(index, 1)} disabled={index === value.length - 1} className="px-1.5 disabled:opacity-30">
                  →
                </button>
              </div>
              <button
                type="button"
                onClick={() => onChange(value.filter((_, i) => i !== index))}
                className="mt-1 w-full rounded-md py-0.5 text-xs text-red-700 hover:bg-red-50"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-1 flex flex-wrap gap-3">
        <label className="btn-secondary btn-inline cursor-pointer !px-4 !py-2 text-xs">
          Add photos
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic"
            multiple
            className="sr-only"
            disabled={Boolean(status)}
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
              if (files.length > 0) void addPhotos(files);
            }}
          />
        </label>
        <label className="btn-secondary btn-inline cursor-pointer !px-4 !py-2 text-xs">
          Add video
          <input
            type="file"
            accept="video/mp4,video/quicktime,video/webm,video/x-m4v"
            className="sr-only"
            disabled={Boolean(status)}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) void addVideo(file);
            }}
          />
        </label>
      </div>
      {status ? <p className="text-xs text-chocolate-soft">{status}</p> : null}
      {error ? <p className="text-xs text-red-700">{error}</p> : null}
    </div>
  );
}
