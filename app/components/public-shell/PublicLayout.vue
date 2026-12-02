<script setup lang="ts">
import Header from "./Header.vue";
import Footer from "./Footer.vue";
import type { FooterGroup, PrimaryDestinations, ShellLink, SocialPlatform } from "./navigation";

defineProps<{
  destinations: PrimaryDestinations;
  footerGroups: readonly FooterGroup[];
  year: number;
  symbolSrc?: string;
  learnLinks?: readonly ShellLink[];
  searchAction?: string;
  account?: ShellLink;
  social?: Partial<Record<SocialPlatform, string>>;
}>();
const mainId = useId();
</script>

<template>
  <div class="public-shell">
    <a class="skip" :href="'#' + mainId">Skip to main content</a>
    <Header :destinations="destinations" :symbol-src="symbolSrc" :learn-links="learnLinks"
      :search-action="searchAction" :account="account" />
    <main :id="mainId" tabindex="-1"><slot /></main>
    <Footer :groups="footerGroups" :year="year" :symbol-src="symbolSrc" :social="social" />
  </div>
</template>

<style scoped>
.public-shell { color: var(--sk-text, CanvasText); background: var(--sk-canvas, Canvas); overflow-wrap: anywhere; }
.skip { position: absolute; z-index: 2; padding: .5rem; background: var(--sk-canvas, Canvas); color: var(--sk-action, LinkText); }
.skip:not(:focus) { clip-path: inset(50%); }
.skip:focus-visible, main:focus-visible { outline: 2px solid var(--sk-focus, CanvasText); outline-offset: -2px; }
</style>
