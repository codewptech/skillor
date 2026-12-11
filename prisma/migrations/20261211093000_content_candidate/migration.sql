-- D005 isolated persistence candidate; do not apply to an existing deployment without D012 review.
CREATE TYPE "PublicationStatus" AS ENUM ('DRAFT','PUBLISHED','ARCHIVED');
CREATE TYPE "ContentAccessPolicy" AS ENUM ('OPEN','AUTHENTICATED');
CREATE TYPE "ContentAudience" AS ENUM ('REFERENCE','REVIEWED');
CREATE TYPE "WebinarState" AS ENUM ('UNSCHEDULED','SCHEDULED','LIVE','COMPLETED','CANCELLED');
CREATE FUNCTION skillor_preserve_content_identity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW."publicId" IS DISTINCT FROM OLD."publicId" OR NEW.audience IS DISTINCT FROM OLD.audience THEN
    RAISE EXCEPTION 'Content identity and audience are immutable';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TABLE "Article" (
    "id" UUID NOT NULL,
    "publicId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "markdown" TEXT NOT NULL,
    "categories" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "access" "ContentAccessPolicy" NOT NULL DEFAULT 'OPEN',
    "audience" "ContentAudience" NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "publishedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "editorialType" TEXT,
    "author" TEXT,
    CONSTRAINT "Article_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Article_id_v7" CHECK (substring("id"::text, 15, 1) = '7' AND substring("id"::text, 20, 1) IN ('8','9','a','b')),
    CONSTRAINT "Article_public_v4" CHECK (substring("publicId"::text, 15, 1) = '4' AND substring("publicId"::text, 20, 1) IN ('8','9','a','b')),
    CONSTRAINT "Article_valid_metadata" CHECK (length(trim("title")) > 0 AND "slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND "revision" >= 1),
    CONSTRAINT "Article_published_date" CHECK ("status" <> 'PUBLISHED' OR "publishedAt" IS NOT NULL)
);
CREATE UNIQUE INDEX "Article_publicId_key" ON "Article"("publicId");
CREATE INDEX "Article_audience_status_publishedAt_idx" ON "Article"("audience","status","publishedAt");
CREATE TRIGGER "Article_immutable_identity" BEFORE UPDATE ON "Article" FOR EACH ROW EXECUTE FUNCTION skillor_preserve_content_identity();
CREATE TABLE "CareerGuide" (
    "id" UUID NOT NULL,
    "publicId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "markdown" TEXT NOT NULL,
    "categories" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "access" "ContentAccessPolicy" NOT NULL DEFAULT 'OPEN',
    "audience" "ContentAudience" NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "publishedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "CareerGuide_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CareerGuide_id_v7" CHECK (substring("id"::text, 15, 1) = '7' AND substring("id"::text, 20, 1) IN ('8','9','a','b')),
    CONSTRAINT "CareerGuide_public_v4" CHECK (substring("publicId"::text, 15, 1) = '4' AND substring("publicId"::text, 20, 1) IN ('8','9','a','b')),
    CONSTRAINT "CareerGuide_valid_metadata" CHECK (length(trim("title")) > 0 AND "slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND "revision" >= 1),
    CONSTRAINT "CareerGuide_published_date" CHECK ("status" <> 'PUBLISHED' OR "publishedAt" IS NOT NULL)
);
CREATE UNIQUE INDEX "CareerGuide_publicId_key" ON "CareerGuide"("publicId");
CREATE INDEX "CareerGuide_audience_status_publishedAt_idx" ON "CareerGuide"("audience","status","publishedAt");
CREATE TRIGGER "CareerGuide_immutable_identity" BEFORE UPDATE ON "CareerGuide" FOR EACH ROW EXECUTE FUNCTION skillor_preserve_content_identity();
CREATE TABLE "Project" (
    "id" UUID NOT NULL,
    "publicId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "markdown" TEXT NOT NULL,
    "categories" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "access" "ContentAccessPolicy" NOT NULL DEFAULT 'OPEN',
    "audience" "ContentAudience" NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "publishedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "suggestedApproach" TEXT,
    CONSTRAINT "Project_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Project_id_v7" CHECK (substring("id"::text, 15, 1) = '7' AND substring("id"::text, 20, 1) IN ('8','9','a','b')),
    CONSTRAINT "Project_public_v4" CHECK (substring("publicId"::text, 15, 1) = '4' AND substring("publicId"::text, 20, 1) IN ('8','9','a','b')),
    CONSTRAINT "Project_valid_metadata" CHECK (length(trim("title")) > 0 AND "slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND "revision" >= 1),
    CONSTRAINT "Project_published_date" CHECK ("status" <> 'PUBLISHED' OR "publishedAt" IS NOT NULL)
);
CREATE UNIQUE INDEX "Project_publicId_key" ON "Project"("publicId");
CREATE INDEX "Project_audience_status_publishedAt_idx" ON "Project"("audience","status","publishedAt");
CREATE TRIGGER "Project_immutable_identity" BEFORE UPDATE ON "Project" FOR EACH ROW EXECUTE FUNCTION skillor_preserve_content_identity();
CREATE TABLE "Webinar" (
    "id" UUID NOT NULL,
    "publicId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "markdown" TEXT NOT NULL,
    "categories" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "access" "ContentAccessPolicy" NOT NULL DEFAULT 'OPEN',
    "audience" "ContentAudience" NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "publishedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "startsAt" TIMESTAMPTZ(3),
    "endsAt" TIMESTAMPTZ(3),
    "timeZone" TEXT,
    "eventState" "WebinarState" NOT NULL DEFAULT 'UNSCHEDULED',
    "speaker" TEXT,
    "meetingUrl" TEXT,
    "recordingUrl" TEXT,
    CONSTRAINT "Webinar_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Webinar_id_v7" CHECK (substring("id"::text, 15, 1) = '7' AND substring("id"::text, 20, 1) IN ('8','9','a','b')),
    CONSTRAINT "Webinar_public_v4" CHECK (substring("publicId"::text, 15, 1) = '4' AND substring("publicId"::text, 20, 1) IN ('8','9','a','b')),
    CONSTRAINT "Webinar_valid_metadata" CHECK (length(trim("title")) > 0 AND "slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND "revision" >= 1),
    CONSTRAINT "Webinar_published_date" CHECK ("status" <> 'PUBLISHED' OR "publishedAt" IS NOT NULL),
    CONSTRAINT "Webinar_valid_schedule" CHECK ("eventState" NOT IN ('SCHEDULED','LIVE') OR ("startsAt" IS NOT NULL AND "endsAt" IS NOT NULL AND "endsAt" > "startsAt" AND length(trim("timeZone")) > 0 AND "timeZone" IS NOT NULL))
);
CREATE UNIQUE INDEX "Webinar_publicId_key" ON "Webinar"("publicId");
CREATE INDEX "Webinar_audience_status_publishedAt_idx" ON "Webinar"("audience","status","publishedAt");
CREATE TRIGGER "Webinar_immutable_identity" BEFORE UPDATE ON "Webinar" FOR EACH ROW EXECUTE FUNCTION skillor_preserve_content_identity();
CREATE TABLE "Resource" (
    "id" UUID NOT NULL,
    "publicId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "markdown" TEXT NOT NULL,
    "categories" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "access" "ContentAccessPolicy" NOT NULL DEFAULT 'OPEN',
    "audience" "ContentAudience" NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "publishedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "externalUrl" TEXT,
    "fileLabel" TEXT,
    CONSTRAINT "Resource_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Resource_id_v7" CHECK (substring("id"::text, 15, 1) = '7' AND substring("id"::text, 20, 1) IN ('8','9','a','b')),
    CONSTRAINT "Resource_public_v4" CHECK (substring("publicId"::text, 15, 1) = '4' AND substring("publicId"::text, 20, 1) IN ('8','9','a','b')),
    CONSTRAINT "Resource_valid_metadata" CHECK (length(trim("title")) > 0 AND "slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND "revision" >= 1),
    CONSTRAINT "Resource_published_date" CHECK ("status" <> 'PUBLISHED' OR "publishedAt" IS NOT NULL)
);
CREATE UNIQUE INDEX "Resource_publicId_key" ON "Resource"("publicId");
CREATE INDEX "Resource_audience_status_publishedAt_idx" ON "Resource"("audience","status","publishedAt");
CREATE TRIGGER "Resource_immutable_identity" BEFORE UPDATE ON "Resource" FOR EACH ROW EXECUTE FUNCTION skillor_preserve_content_identity();
CREATE TABLE "Course" (
    "id" UUID NOT NULL,
    "publicId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "markdown" TEXT NOT NULL,
    "categories" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "access" "ContentAccessPolicy" NOT NULL DEFAULT 'OPEN',
    "audience" "ContentAudience" NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "publishedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "Course_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Course_id_v7" CHECK (substring("id"::text, 15, 1) = '7' AND substring("id"::text, 20, 1) IN ('8','9','a','b')),
    CONSTRAINT "Course_public_v4" CHECK (substring("publicId"::text, 15, 1) = '4' AND substring("publicId"::text, 20, 1) IN ('8','9','a','b')),
    CONSTRAINT "Course_valid_metadata" CHECK (length(trim("title")) > 0 AND "slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND "revision" >= 1),
    CONSTRAINT "Course_published_date" CHECK ("status" <> 'PUBLISHED' OR "publishedAt" IS NOT NULL)
);
CREATE UNIQUE INDEX "Course_publicId_key" ON "Course"("publicId");
CREATE INDEX "Course_audience_status_publishedAt_idx" ON "Course"("audience","status","publishedAt");
CREATE TRIGGER "Course_immutable_identity" BEFORE UPDATE ON "Course" FOR EACH ROW EXECUTE FUNCTION skillor_preserve_content_identity();
CREATE TABLE "Lesson" (
    "id" UUID NOT NULL,
    "publicId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "markdown" TEXT NOT NULL,
    "categories" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "access" "ContentAccessPolicy" NOT NULL DEFAULT 'OPEN',
    "audience" "ContentAudience" NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "publishedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "moduleId" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "notes" TEXT,
    CONSTRAINT "Lesson_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Lesson_id_v7" CHECK (substring("id"::text, 15, 1) = '7' AND substring("id"::text, 20, 1) IN ('8','9','a','b')),
    CONSTRAINT "Lesson_public_v4" CHECK (substring("publicId"::text, 15, 1) = '4' AND substring("publicId"::text, 20, 1) IN ('8','9','a','b')),
    CONSTRAINT "Lesson_valid_metadata" CHECK (length(trim("title")) > 0 AND "slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND "revision" >= 1),
    CONSTRAINT "Lesson_published_date" CHECK ("status" <> 'PUBLISHED' OR "publishedAt" IS NOT NULL),
    CONSTRAINT "Lesson_nonnegative_position" CHECK ("position" >= 0)
);
CREATE UNIQUE INDEX "Lesson_publicId_key" ON "Lesson"("publicId");
CREATE INDEX "Lesson_audience_status_publishedAt_idx" ON "Lesson"("audience","status","publishedAt");
CREATE TRIGGER "Lesson_immutable_identity" BEFORE UPDATE ON "Lesson" FOR EACH ROW EXECUTE FUNCTION skillor_preserve_content_identity();
CREATE TABLE "CourseModule" (
    "id" UUID NOT NULL,
    "courseId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "position" INTEGER NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "CourseModule_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CourseModule_id_v7" CHECK (substring("id"::text, 15, 1) = '7' AND substring("id"::text, 20, 1) IN ('8','9','a','b')),
    CONSTRAINT "CourseModule_valid" CHECK (length(trim("title")) > 0 AND "position" >= 0)
);
CREATE UNIQUE INDEX "CourseModule_courseId_position_key" ON "CourseModule"("courseId","position");
CREATE INDEX "CourseModule_courseId_status_position_idx" ON "CourseModule"("courseId","status","position");
CREATE UNIQUE INDEX "Lesson_moduleId_position_key" ON "Lesson"("moduleId","position");
CREATE INDEX "Lesson_moduleId_status_position_idx" ON "Lesson"("moduleId","status","position");
ALTER TABLE "CourseModule" ADD CONSTRAINT "CourseModule_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Lesson" ADD CONSTRAINT "Lesson_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "CourseModule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE "WebinarParticipant" (
    "id" UUID NOT NULL,
    "webinarId" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "registeredAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WebinarParticipant_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "WebinarParticipant_id_v7" CHECK (substring("id"::text, 15, 1) = '7' AND substring("id"::text, 20, 1) IN ('8','9','a','b'))
);
CREATE UNIQUE INDEX "WebinarParticipant_webinarId_userId_key" ON "WebinarParticipant"("webinarId","userId");
ALTER TABLE "WebinarParticipant" ADD CONSTRAINT "WebinarParticipant_webinarId_fkey" FOREIGN KEY ("webinarId") REFERENCES "Webinar"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "WebinarParticipant" ADD CONSTRAINT "WebinarParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE FUNCTION skillor_preserve_module_identity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW."courseId" IS DISTINCT FROM OLD."courseId" THEN RAISE EXCEPTION 'Module identity and course membership are immutable'; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "CourseModule_immutable_identity" BEFORE UPDATE ON "CourseModule" FOR EACH ROW EXECUTE FUNCTION skillor_preserve_module_identity();
CREATE FUNCTION skillor_enforce_lesson_membership() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE old_course UUID; new_course UUID; new_audience "ContentAudience";
BEGIN
  SELECT m."courseId", c.audience INTO new_course, new_audience FROM "CourseModule" m JOIN "Course" c ON c.id=m."courseId" WHERE m.id=NEW."moduleId";
  IF new_audience IS DISTINCT FROM NEW.audience THEN RAISE EXCEPTION 'Lesson and course audience must match'; END IF;
  IF TG_OP='UPDATE' THEN
    SELECT "courseId" INTO old_course FROM "CourseModule" WHERE id=OLD."moduleId";
    IF old_course IS DISTINCT FROM new_course THEN RAISE EXCEPTION 'Cross-course lesson transfer requires explicit migration'; END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "Lesson_membership" BEFORE INSERT OR UPDATE ON "Lesson" FOR EACH ROW EXECUTE FUNCTION skillor_enforce_lesson_membership();
