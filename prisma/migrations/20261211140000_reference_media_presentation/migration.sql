CREATE TYPE "MediaPresentation" AS ENUM ('DOWNLOAD', 'IMAGE', 'VIDEO');
ALTER TABLE "MediaAttachment" ADD COLUMN "presentation" "MediaPresentation" NOT NULL DEFAULT 'DOWNLOAD', ADD COLUMN "description" TEXT;
ALTER TABLE "MediaAttachment" ADD CONSTRAINT "media_presentation_description" CHECK ("presentation" = 'DOWNLOAD' OR (length(btrim("description")) > 0 AND "description" IS NOT NULL));
