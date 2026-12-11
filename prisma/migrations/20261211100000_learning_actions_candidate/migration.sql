-- Isolated D005 practice and shared media candidate. No production migration authorization.
CREATE TYPE "PracticeKind" AS ENUM ('SINGLE','MULTIPLE','NUMERIC');
CREATE TABLE "PracticeQuestion" (
"id" UUID PRIMARY KEY CHECK (substring("id"::text,15,1)='7' AND substring("id"::text,20,1) IN ('8','9','a','b')), "publicId" UUID NOT NULL UNIQUE CHECK (substring("publicId"::text,15,1)='4' AND substring("publicId"::text,20,1) IN ('8','9','a','b')),
"lessonId" UUID NOT NULL REFERENCES "Lesson"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
"position" INTEGER NOT NULL CHECK ("position">=0), "kind" "PracticeKind" NOT NULL,
"prompt" TEXT NOT NULL CHECK (length(trim("prompt"))>0), "stimulus" TEXT,
"choices" JSONB NOT NULL, "answer" JSONB NOT NULL, "tolerance" DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK ("tolerance">=0 AND "tolerance"<'Infinity'::float8),
"explanation" TEXT NOT NULL CHECK (length(trim("explanation"))>0), UNIQUE("lessonId","position"));
CREATE TABLE "MediaAsset" (
"id" UUID PRIMARY KEY CHECK (substring("id"::text,15,1)='7' AND substring("id"::text,20,1) IN ('8','9','a','b')), "audience" "ContentAudience" NOT NULL,
"storageKey" TEXT NOT NULL, "fileName" TEXT NOT NULL, "mimeType" TEXT NOT NULL,
"size" INTEGER NOT NULL CHECK ("size">0 AND "size"<=20971520), "sha256" TEXT NOT NULL CHECK ("sha256" ~ '^[0-9a-f]{64}$'),
UNIQUE("audience","sha256"), UNIQUE("audience","storageKey"),
CHECK ("storageKey"="sha256"), CHECK (length(trim("fileName"))>0));
CREATE TABLE "MediaAttachment" (
"id" UUID PRIMARY KEY CHECK (substring("id"::text,15,1)='7' AND substring("id"::text,20,1) IN ('8','9','a','b')), "publicId" UUID NOT NULL UNIQUE CHECK (substring("publicId"::text,15,1)='4' AND substring("publicId"::text,20,1) IN ('8','9','a','b')),
"assetId" UUID NOT NULL REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
"label" TEXT NOT NULL CHECK(length(trim("label"))>0),
"articleId" UUID REFERENCES "Article"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
"careerId" UUID REFERENCES "CareerGuide"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
"projectId" UUID REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
"webinarId" UUID REFERENCES "Webinar"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
"resourceId" UUID REFERENCES "Resource"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
"courseId" UUID REFERENCES "Course"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
"lessonId" UUID REFERENCES "Lesson"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
CHECK (num_nonnulls("articleId","careerId","projectId","webinarId","resourceId","courseId","lessonId")=1));
CREATE FUNCTION skillor_attachment_audience() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE a "ContentAudience"; p "ContentAudience";
BEGIN
SELECT audience INTO a FROM "MediaAsset" WHERE id=NEW."assetId";
IF NEW."articleId" IS NOT NULL THEN SELECT audience INTO p FROM "Article" WHERE id=NEW."articleId";
ELSIF NEW."careerId" IS NOT NULL THEN SELECT audience INTO p FROM "CareerGuide" WHERE id=NEW."careerId";
ELSIF NEW."projectId" IS NOT NULL THEN SELECT audience INTO p FROM "Project" WHERE id=NEW."projectId";
ELSIF NEW."webinarId" IS NOT NULL THEN SELECT audience INTO p FROM "Webinar" WHERE id=NEW."webinarId";
ELSIF NEW."resourceId" IS NOT NULL THEN SELECT audience INTO p FROM "Resource" WHERE id=NEW."resourceId";
ELSIF NEW."courseId" IS NOT NULL THEN SELECT audience INTO p FROM "Course" WHERE id=NEW."courseId";
ELSIF NEW."lessonId" IS NOT NULL THEN SELECT audience INTO p FROM "Lesson" WHERE id=NEW."lessonId";
END IF;
IF a IS NULL OR p IS DISTINCT FROM a THEN RAISE EXCEPTION 'Attachment audience mismatch'; END IF;
RETURN NEW;
END; $$;
CREATE TRIGGER media_attachment_audience BEFORE INSERT OR UPDATE ON "MediaAttachment" FOR EACH ROW EXECUTE FUNCTION skillor_attachment_audience();
CREATE FUNCTION skillor_media_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN IF NEW IS DISTINCT FROM OLD THEN RAISE EXCEPTION 'Media asset metadata is immutable; create a new asset'; END IF; RETURN NEW; END; $$;
CREATE TRIGGER media_asset_immutable BEFORE UPDATE ON "MediaAsset" FOR EACH ROW EXECUTE FUNCTION skillor_media_immutable();
