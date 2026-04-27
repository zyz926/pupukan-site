-- CreateTable
CREATE TABLE "PatternRenderMeta" (
    "patternId" TEXT NOT NULL,
    "scale" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "offsetX" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "offsetY" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "rotationDeg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "tileMode" TEXT NOT NULL DEFAULT 'cover',
    "quiltStrength" TEXT NOT NULL DEFAULT 'medium',
    "tileImageUrl" TEXT,
    "layoutImageUrl" TEXT,
    "realImageUrl" TEXT,

    CONSTRAINT "PatternRenderMeta_pkey" PRIMARY KEY ("patternId")
);

-- CreateTable
CREATE TABLE "PatternPhotoCandidate" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "productId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "sourceImageUrl" TEXT NOT NULL,
    "tileImageUrl" TEXT NOT NULL,
    "layoutImageUrl" TEXT NOT NULL,
    "previewImageUrl" TEXT,
    "scale" DOUBLE PRECISION NOT NULL,
    "offsetX" DOUBLE PRECISION NOT NULL,
    "offsetY" DOUBLE PRECISION NOT NULL,
    "rotationDeg" DOUBLE PRECISION NOT NULL,
    "mode" TEXT NOT NULL,
    "cropX" DOUBLE PRECISION NOT NULL,
    "cropY" DOUBLE PRECISION NOT NULL,
    "cropW" DOUBLE PRECISION NOT NULL,
    "cropH" DOUBLE PRECISION NOT NULL,
    "publishedPatternId" TEXT,

    CONSTRAINT "PatternPhotoCandidate_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "PatternRenderMeta" ADD CONSTRAINT "PatternRenderMeta_patternId_fkey" FOREIGN KEY ("patternId") REFERENCES "Pattern"("id") ON DELETE CASCADE ON UPDATE CASCADE;
