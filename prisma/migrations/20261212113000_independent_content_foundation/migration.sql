-- Additive D005 foundation. No existing user data changed.
CREATE TYPE "ContentStatus" AS ENUM ('DRAFT','PUBLISHED','ARCHIVED');
CREATE TYPE "ContentAccess" AS ENUM ('PUBLIC','ACCOUNT');
CREATE TABLE "Course" (
  "id" UUID NOT NULL PRIMARY KEY,
  "publicId" UUID NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "bodyMarkdown" TEXT NOT NULL,
  "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
  "access" "ContentAccess" NOT NULL DEFAULT 'PUBLIC',
  "referenceOnly" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMPTZ(3),
  "reviewedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "Course_id_version" CHECK (substring("id"::text,15,1)='7'),
  CONSTRAINT "Course_public_id_version" CHECK (substring("publicId"::text,15,1)='4' AND substring("publicId"::text,20,1) IN ('8','9','a','b')),
  CONSTRAINT "Course_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT "Course_published_review" CHECK ("status"<>'PUBLISHED' OR ("publishedAt" IS NOT NULL AND "reviewedAt" IS NOT NULL))
);
CREATE UNIQUE INDEX "Course_publicId_key" ON "Course"("publicId");
CREATE INDEX "Course_status_referenceOnly_publishedAt_idx" ON "Course"("status","referenceOnly","publishedAt");
CREATE TABLE "CourseCategory" ("id" UUID PRIMARY KEY,"slug" TEXT NOT NULL,"label" TEXT NOT NULL,"parentId" UUID, CONSTRAINT "CourseCategory_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "CourseCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE, CONSTRAINT "CourseCategory_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), CONSTRAINT "CourseCategory_no_self_parent" CHECK ("parentId" IS NULL OR "parentId"<>"id"));
CREATE UNIQUE INDEX "CourseCategory_slug_key" ON "CourseCategory"("slug");
CREATE INDEX "CourseCategory_parentId_idx" ON "CourseCategory"("parentId");
CREATE TABLE "CourseCategoryMembership" ("contentId" UUID NOT NULL,"categoryId" UUID NOT NULL,PRIMARY KEY("contentId","categoryId"),CONSTRAINT "CourseCategoryMembership_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE,CONSTRAINT "CourseCategoryMembership_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "CourseCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE);
CREATE INDEX "CourseCategoryMembership_categoryId_idx" ON "CourseCategoryMembership"("categoryId");
CREATE TABLE "Article" (
  "id" UUID NOT NULL PRIMARY KEY,
  "publicId" UUID NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "bodyMarkdown" TEXT NOT NULL,
  "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
  "access" "ContentAccess" NOT NULL DEFAULT 'PUBLIC',
  "referenceOnly" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMPTZ(3),
  "reviewedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  "editorialType" TEXT,
  CONSTRAINT "Article_id_version" CHECK (substring("id"::text,15,1)='7'),
  CONSTRAINT "Article_public_id_version" CHECK (substring("publicId"::text,15,1)='4' AND substring("publicId"::text,20,1) IN ('8','9','a','b')),
  CONSTRAINT "Article_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT "Article_published_review" CHECK ("status"<>'PUBLISHED' OR ("publishedAt" IS NOT NULL AND "reviewedAt" IS NOT NULL))
);
CREATE UNIQUE INDEX "Article_publicId_key" ON "Article"("publicId");
CREATE INDEX "Article_status_referenceOnly_publishedAt_idx" ON "Article"("status","referenceOnly","publishedAt");
CREATE TABLE "ArticleCategory" ("id" UUID PRIMARY KEY,"slug" TEXT NOT NULL,"label" TEXT NOT NULL,"parentId" UUID, CONSTRAINT "ArticleCategory_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "ArticleCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE, CONSTRAINT "ArticleCategory_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), CONSTRAINT "ArticleCategory_no_self_parent" CHECK ("parentId" IS NULL OR "parentId"<>"id"));
CREATE UNIQUE INDEX "ArticleCategory_slug_key" ON "ArticleCategory"("slug");
CREATE INDEX "ArticleCategory_parentId_idx" ON "ArticleCategory"("parentId");
CREATE TABLE "ArticleCategoryMembership" ("contentId" UUID NOT NULL,"categoryId" UUID NOT NULL,PRIMARY KEY("contentId","categoryId"),CONSTRAINT "ArticleCategoryMembership_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE,CONSTRAINT "ArticleCategoryMembership_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ArticleCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE);
CREATE INDEX "ArticleCategoryMembership_categoryId_idx" ON "ArticleCategoryMembership"("categoryId");
CREATE TABLE "CareerGuide" (
  "id" UUID NOT NULL PRIMARY KEY,
  "publicId" UUID NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "bodyMarkdown" TEXT NOT NULL,
  "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
  "access" "ContentAccess" NOT NULL DEFAULT 'PUBLIC',
  "referenceOnly" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMPTZ(3),
  "reviewedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "CareerGuide_id_version" CHECK (substring("id"::text,15,1)='7'),
  CONSTRAINT "CareerGuide_public_id_version" CHECK (substring("publicId"::text,15,1)='4' AND substring("publicId"::text,20,1) IN ('8','9','a','b')),
  CONSTRAINT "CareerGuide_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT "CareerGuide_published_review" CHECK ("status"<>'PUBLISHED' OR ("publishedAt" IS NOT NULL AND "reviewedAt" IS NOT NULL))
);
CREATE UNIQUE INDEX "CareerGuide_publicId_key" ON "CareerGuide"("publicId");
CREATE INDEX "CareerGuide_status_referenceOnly_publishedAt_idx" ON "CareerGuide"("status","referenceOnly","publishedAt");
CREATE TABLE "CareerGuideCategory" ("id" UUID PRIMARY KEY,"slug" TEXT NOT NULL,"label" TEXT NOT NULL,"parentId" UUID, CONSTRAINT "CareerGuideCategory_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "CareerGuideCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE, CONSTRAINT "CareerGuideCategory_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), CONSTRAINT "CareerGuideCategory_no_self_parent" CHECK ("parentId" IS NULL OR "parentId"<>"id"));
CREATE UNIQUE INDEX "CareerGuideCategory_slug_key" ON "CareerGuideCategory"("slug");
CREATE INDEX "CareerGuideCategory_parentId_idx" ON "CareerGuideCategory"("parentId");
CREATE TABLE "CareerGuideCategoryMembership" ("contentId" UUID NOT NULL,"categoryId" UUID NOT NULL,PRIMARY KEY("contentId","categoryId"),CONSTRAINT "CareerGuideCategoryMembership_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "CareerGuide"("id") ON DELETE CASCADE ON UPDATE CASCADE,CONSTRAINT "CareerGuideCategoryMembership_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "CareerGuideCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE);
CREATE INDEX "CareerGuideCategoryMembership_categoryId_idx" ON "CareerGuideCategoryMembership"("categoryId");
CREATE TABLE "Project" (
  "id" UUID NOT NULL PRIMARY KEY,
  "publicId" UUID NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "bodyMarkdown" TEXT NOT NULL,
  "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
  "access" "ContentAccess" NOT NULL DEFAULT 'PUBLIC',
  "referenceOnly" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMPTZ(3),
  "reviewedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "Project_id_version" CHECK (substring("id"::text,15,1)='7'),
  CONSTRAINT "Project_public_id_version" CHECK (substring("publicId"::text,15,1)='4' AND substring("publicId"::text,20,1) IN ('8','9','a','b')),
  CONSTRAINT "Project_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT "Project_published_review" CHECK ("status"<>'PUBLISHED' OR ("publishedAt" IS NOT NULL AND "reviewedAt" IS NOT NULL))
);
CREATE UNIQUE INDEX "Project_publicId_key" ON "Project"("publicId");
CREATE INDEX "Project_status_referenceOnly_publishedAt_idx" ON "Project"("status","referenceOnly","publishedAt");
CREATE TABLE "ProjectCategory" ("id" UUID PRIMARY KEY,"slug" TEXT NOT NULL,"label" TEXT NOT NULL,"parentId" UUID, CONSTRAINT "ProjectCategory_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "ProjectCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE, CONSTRAINT "ProjectCategory_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), CONSTRAINT "ProjectCategory_no_self_parent" CHECK ("parentId" IS NULL OR "parentId"<>"id"));
CREATE UNIQUE INDEX "ProjectCategory_slug_key" ON "ProjectCategory"("slug");
CREATE INDEX "ProjectCategory_parentId_idx" ON "ProjectCategory"("parentId");
CREATE TABLE "ProjectCategoryMembership" ("contentId" UUID NOT NULL,"categoryId" UUID NOT NULL,PRIMARY KEY("contentId","categoryId"),CONSTRAINT "ProjectCategoryMembership_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE,CONSTRAINT "ProjectCategoryMembership_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ProjectCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE);
CREATE INDEX "ProjectCategoryMembership_categoryId_idx" ON "ProjectCategoryMembership"("categoryId");
CREATE TABLE "Webinar" (
  "id" UUID NOT NULL PRIMARY KEY,
  "publicId" UUID NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "bodyMarkdown" TEXT NOT NULL,
  "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
  "access" "ContentAccess" NOT NULL DEFAULT 'PUBLIC',
  "referenceOnly" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMPTZ(3),
  "reviewedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "Webinar_id_version" CHECK (substring("id"::text,15,1)='7'),
  CONSTRAINT "Webinar_public_id_version" CHECK (substring("publicId"::text,15,1)='4' AND substring("publicId"::text,20,1) IN ('8','9','a','b')),
  CONSTRAINT "Webinar_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT "Webinar_published_review" CHECK ("status"<>'PUBLISHED' OR ("publishedAt" IS NOT NULL AND "reviewedAt" IS NOT NULL))
);
CREATE UNIQUE INDEX "Webinar_publicId_key" ON "Webinar"("publicId");
CREATE INDEX "Webinar_status_referenceOnly_publishedAt_idx" ON "Webinar"("status","referenceOnly","publishedAt");
CREATE TABLE "WebinarCategory" ("id" UUID PRIMARY KEY,"slug" TEXT NOT NULL,"label" TEXT NOT NULL,"parentId" UUID, CONSTRAINT "WebinarCategory_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "WebinarCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE, CONSTRAINT "WebinarCategory_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), CONSTRAINT "WebinarCategory_no_self_parent" CHECK ("parentId" IS NULL OR "parentId"<>"id"));
CREATE UNIQUE INDEX "WebinarCategory_slug_key" ON "WebinarCategory"("slug");
CREATE INDEX "WebinarCategory_parentId_idx" ON "WebinarCategory"("parentId");
CREATE TABLE "WebinarCategoryMembership" ("contentId" UUID NOT NULL,"categoryId" UUID NOT NULL,PRIMARY KEY("contentId","categoryId"),CONSTRAINT "WebinarCategoryMembership_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "Webinar"("id") ON DELETE CASCADE ON UPDATE CASCADE,CONSTRAINT "WebinarCategoryMembership_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "WebinarCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE);
CREATE INDEX "WebinarCategoryMembership_categoryId_idx" ON "WebinarCategoryMembership"("categoryId");
CREATE TABLE "Resource" (
  "id" UUID NOT NULL PRIMARY KEY,
  "publicId" UUID NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "bodyMarkdown" TEXT NOT NULL,
  "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
  "access" "ContentAccess" NOT NULL DEFAULT 'PUBLIC',
  "referenceOnly" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMPTZ(3),
  "reviewedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "Resource_id_version" CHECK (substring("id"::text,15,1)='7'),
  CONSTRAINT "Resource_public_id_version" CHECK (substring("publicId"::text,15,1)='4' AND substring("publicId"::text,20,1) IN ('8','9','a','b')),
  CONSTRAINT "Resource_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT "Resource_published_review" CHECK ("status"<>'PUBLISHED' OR ("publishedAt" IS NOT NULL AND "reviewedAt" IS NOT NULL))
);
CREATE UNIQUE INDEX "Resource_publicId_key" ON "Resource"("publicId");
CREATE INDEX "Resource_status_referenceOnly_publishedAt_idx" ON "Resource"("status","referenceOnly","publishedAt");
CREATE TABLE "ResourceCategory" ("id" UUID PRIMARY KEY,"slug" TEXT NOT NULL,"label" TEXT NOT NULL,"parentId" UUID, CONSTRAINT "ResourceCategory_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "ResourceCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE, CONSTRAINT "ResourceCategory_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), CONSTRAINT "ResourceCategory_no_self_parent" CHECK ("parentId" IS NULL OR "parentId"<>"id"));
CREATE UNIQUE INDEX "ResourceCategory_slug_key" ON "ResourceCategory"("slug");
CREATE INDEX "ResourceCategory_parentId_idx" ON "ResourceCategory"("parentId");
CREATE TABLE "ResourceCategoryMembership" ("contentId" UUID NOT NULL,"categoryId" UUID NOT NULL,PRIMARY KEY("contentId","categoryId"),CONSTRAINT "ResourceCategoryMembership_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "Resource"("id") ON DELETE CASCADE ON UPDATE CASCADE,CONSTRAINT "ResourceCategoryMembership_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ResourceCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE);
CREATE INDEX "ResourceCategoryMembership_categoryId_idx" ON "ResourceCategoryMembership"("categoryId");
CREATE TABLE "CourseModule" ("id" UUID PRIMARY KEY,"courseId" UUID NOT NULL,"title" TEXT NOT NULL,"position" INTEGER NOT NULL CHECK ("position">0),CONSTRAINT "CourseModule_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE RESTRICT ON UPDATE CASCADE);
CREATE UNIQUE INDEX "CourseModule_courseId_position_key" ON "CourseModule"("courseId","position");
CREATE TABLE "Lesson" (
  "id" UUID NOT NULL PRIMARY KEY,
  "publicId" UUID NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "bodyMarkdown" TEXT NOT NULL,
  "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
  "access" "ContentAccess" NOT NULL DEFAULT 'PUBLIC',
  "referenceOnly" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMPTZ(3),
  "reviewedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  "moduleId" UUID NOT NULL,
  "position" INTEGER NOT NULL CHECK ("position">0),
  CONSTRAINT "Lesson_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "CourseModule"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Lesson_id_version" CHECK (substring("id"::text,15,1)='7'),
  CONSTRAINT "Lesson_public_id_version" CHECK (substring("publicId"::text,15,1)='4' AND substring("publicId"::text,20,1) IN ('8','9','a','b')),
  CONSTRAINT "Lesson_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT "Lesson_published_review" CHECK ("status"<>'PUBLISHED' OR ("publishedAt" IS NOT NULL AND "reviewedAt" IS NOT NULL))
);
CREATE UNIQUE INDEX "Lesson_publicId_key" ON "Lesson"("publicId");
CREATE INDEX "Lesson_status_referenceOnly_publishedAt_idx" ON "Lesson"("status","referenceOnly","publishedAt");
CREATE UNIQUE INDEX "Lesson_moduleId_position_key" ON "Lesson"("moduleId","position");
