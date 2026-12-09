<script setup lang="ts">
import PublicLayout from "~/components/public-shell/PublicLayout.vue";
import type { PrimaryDestinations, FooterGroup } from "~/components/public-shell/navigation";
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
    <div class="review-notice" role="note">Engineering review · sample content and provisional route wiring · not approved for development integration</div>
    <div class="review-page"><NuxtPage /></div>
  </PublicLayout>
</template>
<style>
.review-page { max-width: var(--sk-container-standard, 82.5rem); padding: clamp(1rem, 4vw, 3rem); margin: auto; min-height: 55vh; }
.review-notice { background: var(--sk-surface-selected); color: var(--sk-text); padding: .65rem 1rem; text-align: center; font-size: .875rem; }
</style>
