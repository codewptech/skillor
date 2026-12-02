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
    <div class="brand-band"><Brand :symbol-src="symbolSrc" /></div>
    <div class="lower">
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
    </div>
  </footer>
</template>

<style scoped>
.brand-band, .lower { padding: var(--sk-space-4, 1rem); }
.brand-band { background: var(--sk-surface-cool, Canvas); }
.lower {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: var(--sk-space-6, 1.5rem);
  background: var(--sk-footer-surface, Canvas);
  color: var(--sk-footer-text, CanvasText);
}
.lower h2 { color: var(--sk-canvas, CanvasText); font-size: 1rem; }
.lower a { color: inherit; }
.lower a:hover { color: var(--sk-footer-hover, LinkText); }
.lower a:focus-visible { outline: 2px solid var(--sk-focus-on-navy, CanvasText); outline-offset: 2px; }
ul { margin: 0; padding: 0; list-style: none; }
.bottom { grid-column: 1 / -1; }
.social { display: flex; flex-wrap: wrap; gap: var(--sk-space-4, 1rem); }
</style>
