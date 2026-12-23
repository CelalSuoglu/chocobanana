/**
 * Real sticker sheets sold once. This list is the only source for the
 * sticker shop. Leave it empty until a product has a real image, name,
 * description, and CAD price. Do not put sample prices here.
 */
export type StickerSheetListing = {
  id: string;
  nameEn: string;
  descriptionEn: string;
  /** CAD cents. Required before a sheet can be published. */
  amountCadCents: number;
  imageSrc: string;
  /** Extra photos shown after imageSrc in the swipe gallery. */
  moreImages?: string[];
  /**
   * Pieces left, set by hand. Shows "Only N left" and caps the quantity a
   * customer can buy. Lower it (or remove the listing) after each sale.
   */
  stockLeft?: number;
};

export const stickerSheetListings: readonly StickerSheetListing[] = [
  {
    id: "xmas-mug-sticker-sheet",
    nameEn: "Xmas Mug Sticker Sheet",
    descriptionEn:
      "Cozy holiday mugs, candy canes, bows and bells on one pink striped sheet.",
    amountCadCents: 400,
    stockLeft: 1,
    imageSrc: "/stickers/xmas-mug-sticker-sheet-v2.jpg",
  },
  // Olivia Rodrigo and Tortured Poets sheets are off sale for now: they use
  // artist names, an album title and lyric lines (rights/trademark risk).
  {
    id: "tiny-tasks-sticker-sheet",
    nameEn: "Tiny Tasks Sticker Sheet",
    descriptionEn:
      "To do, done, reminder and habit trackers to plan your week on a pink striped sheet.",
    amountCadCents: 400,
    stockLeft: 3,
    imageSrc: "/stickers/tiny-tasks-sticker-sheet-v2.jpg",
  },
  {
    id: "starry-numbers-sticker-sheet",
    nameEn: "Starry Numbers Sticker Sheet",
    descriptionEn:
      "Pastel star numbers 0 to 9 with little symbols for dates and lists, on a sky blue sheet.",
    amountCadCents: 400,
    stockLeft: 4,
    imageSrc: "/stickers/starry-numbers-sticker-sheet-v2.jpg",
  },
  {
    id: "grocery-run-sticker-pack",
    nameEn: "Grocery Run Sticker Pack",
    descriptionEn:
      "A little grocery run for your journal, planner, or scrapbook! This 19-piece sticker pack includes 18 mini stickers of fruits, veggies and grocery favorites, plus 1 large shopping basket sticker. Fill your basket with avocados, bananas, milk, pasta and more.",
    amountCadCents: 600,
    stockLeft: 3,
    imageSrc: "/stickers/grocery-run-sticker-pack.jpg",
    moreImages: ["/stickers/grocery-run-sticker-pack-2.jpg"],
  },
  {
    id: "little-bit-of-everything-sticker-sheet",
    nameEn: "A Little Bit of Everything Sticker Sheet",
    descriptionEn:
      "Puzzle blocks, washi tape strips, scissors, an admit-one ticket, a cosy caterpillar, a colour cube and a \"keeping this forever\" rosette on a bright green sheet.",
    amountCadCents: 400,
    stockLeft: 4,
    imageSrc: "/stickers/little-bit-of-everything-sticker-sheet.jpg",
    moreImages: ["/stickers/little-bit-of-everything-sticker-sheet-2.jpg"],
  },
  {
    id: "little-bouquets-sticker-sheet",
    nameEn: "Little Bouquets Sticker Sheet",
    descriptionEn:
      "Eight little flower bouquets: daisies, roses, lavender, peonies, poppies, tulips, sunflowers and forget-me-nots, wrapped in striped, checked and dotted paper on a sparkly pink sheet.",
    amountCadCents: 400,
    stockLeft: 3,
    imageSrc: "/stickers/little-bouquets-sticker-sheet.jpg",
    moreImages: ["/stickers/little-bouquets-sticker-sheet-2.jpg"],
  },
  {
    id: "binder-clips-washi-sticker-sheet",
    nameEn: "Binder Clips & Washi Sticker Sheet",
    descriptionEn:
      "Patterned binder clips, bulldog clips and washi tape strips in checks, stripes and polka dots on a lilac grid sheet.",
    amountCadCents: 400,
    stockLeft: 3,
    imageSrc: "/stickers/binder-clips-washi-sticker-sheet.jpg",
    moreImages: ["/stickers/binder-clips-washi-sticker-sheet-2.jpg"],
  },
  {
    id: "photo-booth-memories-sticker-sheet",
    nameEn: "Photo Booth Memories Sticker Sheet",
    descriptionEn:
      "A photo booth strip of two best friends, a pink camera, washi tapes, a gingham bow, paper clips, a heart clip and tiny doodles on a green sheet.",
    amountCadCents: 400,
    stockLeft: 3,
    imageSrc: "/stickers/photo-booth-memories-sticker-sheet.jpg",
    moreImages: ["/stickers/photo-booth-memories-sticker-sheet-2.jpg"],
  },
  {
    id: "mystery-sticker-bag",
    nameEn: "Mystery Sticker Bag",
    descriptionEn:
      "Each bag includes 3 surprise sticker sheets + little extras. The photo shows just a few of the designs you might receive!",
    amountCadCents: 1100,
    imageSrc: "/stickers/mystery-sticker-bag.jpg",
  },
  {
    id: "fish-market-sticker-pack",
    nameEn: "Fish Market Sticker Pack",
    descriptionEn:
      "A little trip to the fish market! This 12-piece sticker pack includes 11 mini stickers (fish, a clownfish, a pufferfish, a seahorse, a crab, a starfish, coral, seaweed and bubbles) plus 1 large fish tank sticker.",
    amountCadCents: 500,
    imageSrc: "/stickers/fish-market-sticker-pack.jpg",
  },
];

/**
 * Postage per sticker sheet (CAD cents), added as the Checkout shipping line:
 * CA$1 a sheet in Canada, CA$2 to the USA, CA$3 elsewhere.
 */
export const STICKER_POSTAGE_PER_SHEET_CAD_CENTS = {
  canada: 100,
  usa: 200,
  international: 300,
} as const;
