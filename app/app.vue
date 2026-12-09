<script setup lang="ts">
import PublicLayout from "~/components/public-shell/PublicLayout.vue";
import type { PrimaryDestinations, FooterGroup } from "~/components/public-shell/navigation";
const review = useRuntimeConfig().public;
const destinations: PrimaryDestinations = { Learn: "/learn", Articles: "/articles", Careers: "/careers", Projects: "/projects", Webinars: "/webinars" };
const footerGroups: FooterGroup[] = [
  { label: "Learning", links: [{ label: "Learn", to: "/learn" }, { label: "Articles", to: "/articles" }, { label: "Resources", to: "/resources" }] },
  { label: "Explore", links: [{ label: "Careers", to: "/careers" }, { label: "Projects", to: "/projects" }, { label: "Webinars", to: "/webinars" }] },
];
useHead({ htmlAttrs: { lang: "en" }, title: "Skillor — Review", meta: [{ name: "robots", content: "noindex, nofollow" }] });
</script>
<template>
  <NuxtRouteAnnouncer />
  <PublicLayout :destinations="destinations" :footer-groups="footerGroups" :year="2026" :learn-links="[{label:'Resources',to:'/resources'}]" search-action="/search">
    <div class="review-notice" role="note" :data-review-profile="review.reviewProfile" :data-review-revision="review.reviewRevision">{{ review.reviewLabel }} · synthetic sample content</div>
    <div class="review-page"><NuxtPage /></div>
  </PublicLayout>
</template>
<style>
.review-page { box-sizing: border-box; max-inline-size: var(--sk-container-standard, 82.5rem); padding: clamp(1rem, 4vw, 3rem) var(--sk-layout-gutter-mobile, 1rem); margin-inline: auto; min-block-size: 55vh; }
@media (min-width: 48rem) { .review-page { padding-inline: var(--sk-layout-gutter-desktop, 2rem); } }
.review-notice { background: var(--sk-surface-selected); color: var(--sk-text); padding: .65rem 1rem; text-align: center; font-size: .875rem; }
</style>
