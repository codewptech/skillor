<script setup lang="ts">
import Brand from "./Brand.vue";
import { socialOrder, type FooterGroup, type SocialPlatform } from "./navigation";

defineProps<{
  symbolSrc?: string;
  groups: readonly FooterGroup[];
  social?: Partial<Record<SocialPlatform, string>>;
  year: number;
}>();
</script>

<template>
  <footer>
    <div class="brand-band"><div class="inner brand-inner"><Brand :symbol-src="symbolSrc" /></div></div>
    <div class="lower"><div class="inner footer-grid">
      <nav v-for="group in groups" :key="group.label" :aria-label="group.label">
        <h2>{{ group.label }}</h2>
        <ul>
          <li v-for="link in group.links" :key="link.to"><NuxtLink :to="link.to">{{ link.label }}</NuxtLink></li>
        </ul>
      </nav>
      <div class="bottom">
        <small>© {{ year }} Skillor</small>
        <ul class="social">
          <template v-for="platform in socialOrder" :key="platform">
            <li v-if="social?.[platform]"><a :href="social[platform]">{{ platform }}</a></li>
          </template>
        </ul>
      </div>
    </div></div>
  </footer>
</template>

<style scoped>
.inner { box-sizing: border-box; max-inline-size: var(--sk-container-standard, 82.5rem); margin-inline: auto; padding: var(--sk-space-6, 1.5rem) var(--sk-layout-gutter-mobile, 1rem); }
.brand-band { background: var(--sk-surface-cool, Canvas); }
.footer-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: var(--sk-space-6, 1.5rem);
}
.lower { background: var(--sk-footer-surface, Canvas); color: var(--sk-footer-text, CanvasText); }
.lower h2 { color: var(--sk-canvas, CanvasText); font-size: 1rem; }
.lower a { color: inherit; }
.lower a:hover { color: var(--sk-footer-hover, LinkText); }
.lower a:focus-visible { outline: 2px solid var(--sk-focus-on-navy, CanvasText); outline-offset: 2px; }
ul { margin: 0; padding: 0; list-style: none; }
.bottom { grid-column: 1 / -1; border-block-start: 1px solid var(--sk-text-muted, CanvasText); padding-block-start: 1rem; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 1rem; }
.lower li + li { margin-block-start: .35rem; }
.lower .social li { margin: 0; }
@media (min-width: 48rem) { .inner { padding-inline: var(--sk-layout-gutter-desktop, 2rem); } }
.social { display: flex; flex-wrap: wrap; gap: var(--sk-space-4, 1rem); }
</style>
