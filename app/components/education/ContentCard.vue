<script setup lang="ts">
import { systemLabels, type ContentSummary } from "./content";

defineProps<{ item: ContentSummary }>();
</script>

<template>
  <article class="card" :data-system="item.system">
    <p class="label">{{ systemLabels[item.system] }}</p>
    <h3><NuxtLink :to="item.to">{{ item.title }}</NuxtLink></h3>
    <p v-if="item.summary">{{ item.summary }}</p>
  </article>
</template>

<style scoped>
.card {
  padding: var(--sk-space-6, 1.5rem);
  overflow-wrap: anywhere;
  border: 1px solid var(--sk-border, CanvasText);
  border-radius: var(--sk-radius-lg, .75rem);
  background: var(--sk-canvas, Canvas);
  color: var(--sk-text, CanvasText);
}
.label { display: inline-block; padding: .25em .5em; margin: 0; background: var(--accent-surface, Canvas); color: var(--accent-text, CanvasText); }
[data-system="articles"] { --accent-surface: var(--sk-palette-amber-soft); --accent-text: var(--sk-palette-amber); }
[data-system="courses"] { --accent-surface: var(--sk-palette-teal-soft); --accent-text: var(--sk-text); }
[data-system="careers"] { --accent-surface: var(--sk-palette-violet-soft); --accent-text: var(--sk-palette-violet); }
[data-system="projects"] { --accent-surface: var(--sk-palette-forest-soft); --accent-text: var(--sk-palette-forest); }
[data-system="webinars"] { --accent-surface: var(--sk-palette-rose-soft); --accent-text: var(--sk-palette-rose); }
[data-system="resources"] { --accent-surface: var(--sk-surface-selected); --accent-text: var(--sk-action); }
a { color: var(--sk-action, LinkText); }
a:focus-visible { outline: 2px solid var(--sk-focus, CanvasText); outline-offset: 2px; }
</style>
