import type { StickerSheetListing } from "@/lib/catalog/sticker-sheets";

/**
 * Printed 4 x 6 inch postcards, sold once. Postage is added at checkout the
 * same way as sticker sheets (per item, by delivery region).
 */
export const postcardListings: readonly StickerSheetListing[] = [
  {
    id: "make-a-wish-postcard",
    nameEn: "Make a Wish Postcard",
    descriptionEn:
      "Three little fairy cats put the finishing touches on a pastel birthday cake with pink bows, tiny flowers, and a single candle. A sweet birthday surprise for a cat lover.\n\nIncludes one printed 4 × 6 inch postcard. The back has space for a handwritten message, three address lines, and a spot for a stamp.",
    amountCadCents: 400,
    imageSrc: "/postcards/make-a-wish-postcard-cover.jpg",
    moreImages: [
      "/postcards/make-a-wish-postcard.jpg",
      "/postcards/make-a-wish-postcard-2.jpg",
    ],
  },
];
