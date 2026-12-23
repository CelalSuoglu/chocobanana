-- Pieces left per shop item (sticker sheets, postcards, owner-added products).
-- No row = the starting count in the code catalog (stockLeft), if any.
-- quantity -1 = not tracked (unlimited).
CREATE TABLE "ProductStock" (
    "productId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductStock_pkey" PRIMARY KEY ("productId")
);

-- Products the owner adds in the owner panel.
CREATE TABLE "ShopProduct" (
    "id" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "descriptionEn" TEXT NOT NULL,
    "amountCadCents" INTEGER NOT NULL,
    "imageIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShopProduct_pkey" PRIMARY KEY ("id")
);

-- Product photos uploaded in the owner panel (resized JPEG/PNG/WebP).
CREATE TABLE "ShopImage" (
    "id" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShopImage_pkey" PRIMARY KEY ("id")
);
