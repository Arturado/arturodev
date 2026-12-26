ALTER TABLE "HeroSlide" ADD COLUMN "secondaryCtaText" TEXT;
ALTER TABLE "HeroSlide" ADD COLUMN "secondaryCtaTextEn" TEXT;
ALTER TABLE "HeroSlide" ADD COLUMN "secondaryCtaUrl" TEXT;
ALTER TABLE "HeroSlide" ADD COLUMN "backgroundColor" TEXT DEFAULT '#F7F6F2';
ALTER TABLE "HeroSlide" ADD COLUMN "textColor" TEXT DEFAULT '#191919';
ALTER TABLE "HeroSlide" ADD COLUMN "linkTarget" TEXT DEFAULT 'internal';
ALTER TABLE "HeroSlide" ADD COLUMN "secondaryLinkTarget" TEXT DEFAULT 'internal';
UPDATE "HeroSlide" SET "linkTarget" = 'external' WHERE "ctaUrl" ~ '^https://';

CREATE TABLE "CurriculumDocument" (
  "id" TEXT NOT NULL DEFAULT 'primary',
  "content" JSONB NOT NULL,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CurriculumDocument_pkey" PRIMARY KEY ("id")
);
