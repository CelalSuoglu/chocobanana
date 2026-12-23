/** Photo and video URLs used in product and Mail Club galleries. */

const VIDEO_EXT = /\.(mp4|m4v|mov|webm)(\?|#|$)/i;

export function isVideoUrl(url: string): boolean {
  return VIDEO_EXT.test(url);
}

/** First photo in a media list (cards and thumbnails show photos only). */
export function firstPhoto(media: readonly string[], fallback = "/logo.jpg"): string {
  return media.find((url) => !isVideoUrl(url)) ?? fallback;
}

/** Accept only our own photo route, public files and Vercel Blob URLs. */
export function isAllowedMediaUrl(url: string): boolean {
  if (url.startsWith("/api/shop-images/") || /^\/[a-z0-9/_.-]+$/i.test(url)) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}
