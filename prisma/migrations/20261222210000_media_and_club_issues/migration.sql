-- Ordered photos and videos (URLs) for shop products. When set, they replace
-- imageIds. A ShopProduct row whose id matches a built-in product overrides it.
ALTER TABLE "ShopProduct" ADD COLUMN "mediaUrls" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Mail Club issues managed in the owner panel. A row whose slug matches a
-- built-in issue (december-2026, january-2027) overrides or hides it.
CREATE TABLE "ClubIssue" (
    "slug" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "number" INTEGER NOT NULL,
    "titleEn" TEXT NOT NULL DEFAULT '',
    "bodyEn" TEXT NOT NULL DEFAULT '',
    "mediaUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClubIssue_pkey" PRIMARY KEY ("slug")
);
