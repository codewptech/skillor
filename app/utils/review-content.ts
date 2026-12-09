import type { ContentSummary } from "~/components/education/content";
import {
  publicDiscoveryMetadata,
  type DiscoverySource,
} from "../../shared/domain/content-access.ts";
import { isPublicContentId } from "../../shared/domain/content-identity.ts";
export const sections = {
  learn: "courses",
  articles: "articles",
  careers: "careers",
  projects: "projects",
  webinars: "webinars",
  resources: "resources",
} as const;
export const labels = {
  learn: "Learn",
  articles: "Articles",
  careers: "Careers",
  projects: "Projects",
  webinars: "Webinars",
  resources: "Resources",
} as const;
export type Section = keyof typeof sections;
export function isSection(value: string): value is Section {
  return Object.hasOwn(sections, value);
}
const samples: Record<Section, [string, string][]> = {
  learn: [
    [
      "Business foundations",
      "Explore how businesses create and deliver value.",
    ],
    [
      "Professional communication",
      "Explore clear communication in a workplace.",
    ],
  ],
  articles: [
    [
      "Understanding business models",
      "An example of editorial reading and article discovery.",
    ],
    [
      "Revenue and costs",
      "An example of a business concept explained in writing.",
    ],
  ],
  careers: [
    ["Marketing roles", "Explore a sample career description."],
    ["Business analysis", "Explore another sample career path."],
  ],
  projects: [
    ["Customer research", "An example of a practical business investigation."],
    ["Market comparison", "An example of a structured business task."],
  ],
  webinars: [
    [
      "Introduction to business",
      "A sample session listing; no event is scheduled.",
    ],
    [
      "Career exploration",
      "A sample webinar listing; no registration is available.",
    ],
  ],
  resources: [
    ["Business glossary", "A sample reference listing; no file is available."],
    ["Study planning", "A sample learning resource listing."],
  ],
};
interface ReviewDiscoverySource extends DiscoverySource {
  readonly publicSummary: string;
}

export function reviewContentSummary(
  source: ReviewDiscoverySource,
  section: Section,
  sample: number,
): ContentSummary | undefined {
  const metadata = publicDiscoveryMetadata(source);
  if (
    !metadata ||
    metadata.system !== sections[section] ||
    !Number.isSafeInteger(sample) ||
    sample < 1
  )
    return;

  return {
    system: metadata.system,
    title: metadata.title,
    summary: source.publicSummary,
    to: `/${section}/sample-${sample}`,
  };
}

export const allItems: ContentSummary[] = Object.keys(sections)
  .filter(isSection)
  .flatMap((section, sectionIndex) =>
    samples[section].flatMap(([title, publicSummary], index) => {
      const sample = index + 1;
      // Synthetic fixture identifiers stay separate from the existing review URLs.
      const suffix = `${sectionIndex + 1}${String(sample).padStart(11, "0")}`;
      const publicId = `00000000-0000-4000-8000-${suffix}`;
      if (!isPublicContentId(publicId))
        throw new Error("Invalid review fixture ID");
      const summary = reviewContentSummary(
        {
          system: sections[section],
          publicId,
          slug: `sample-${sample}`,
          title,
          publicSummary,
          published: true,
        },
        section,
        sample,
      );
      return summary ? [summary] : [];
    }),
  );

export function filterItems(query: string, section?: Section) {
  const search = query.toLowerCase();
  return allItems.filter(
    (item) =>
      (!section || item.system === sections[section]) &&
      (!search ||
        `${item.title} ${item.summary}`.toLowerCase().includes(search)),
  );
}
