export interface ShellLink {
  label: string;
  to: string;
}

export const primaryLabels = ["Learn", "Articles", "Careers", "Projects", "Webinars"] as const;
export type PrimaryLabel = (typeof primaryLabels)[number];
export type PrimaryDestinations = Partial<Record<PrimaryLabel, string>>;

export const socialOrder = ["YouTube", "Instagram", "Facebook", "LinkedIn"] as const;
export type SocialPlatform = (typeof socialOrder)[number];

export interface FooterGroup {
  label: string;
  links: readonly ShellLink[];
}
