import { readShopImage } from "@/lib/catalog/shop-db";

/** Product photos uploaded in the owner panel. Ids are random and never reused. */
export async function GET(_request: Request, ctx: RouteContext<"/api/shop-images/[id]">) {
  const { id } = await ctx.params;
  const image = await readShopImage(id).catch(() => null);
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(image.data), {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
