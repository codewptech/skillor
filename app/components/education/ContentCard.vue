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
  box-sizing: border-box;
  block-size: 100%;
  padding: var(--sk-space-6, 1.5rem);
  overflow-wrap: anywhere;
  border: 1px solid var(--sk-border, CanvasText);
  border-radius: var(--sk-radius-lg, .75rem);
  background: var(--sk-canvas, Canvas);
  color: var(--sk-text, CanvasText);
}
.card:hover { border-color: var(--sk-control-boundary, CanvasText); }
h3 { margin: .65em 0 .35em; font-size: 1.125rem; line-height: 1.4; }
h3 + p { margin: 0; color: var(--sk-text-muted, CanvasText); }
.label { border-radius: var(--sk-radius-sm, .25rem); font-size: .875rem; font-weight: 650; display: inline-block; padding: .25em .5em; margin: 0; background: var(--accent-surface, Canvas); color: var(--accent-text, CanvasText); }
[data-system="articles"] { --accent-surface: var(--sk-palette-amber-soft); --accent-text: var(--sk-palette-amber); }
[data-system="courses"] { --accent-surface: var(--sk-palette-teal-soft); --accent-text: var(--sk-text); }
[data-system="careers"] { --accent-surface: var(--sk-palette-violet-soft); --accent-text: var(--sk-palette-violet); }
[data-system="projects"] { --accent-surface: var(--sk-palette-forest-soft); --accent-text: var(--sk-palette-forest); }
[data-system="webinars"] { --accent-surface: var(--sk-palette-rose-soft); --accent-text: var(--sk-palette-rose); }
[data-system="resources"] { --accent-surface: var(--sk-surface-selected); --accent-text: var(--sk-action); }
a { color: var(--sk-action, LinkText); text-underline-offset: .2em; }
a:hover { color: var(--sk-action-hover, LinkText); text-decoration-thickness: .12em; }
a:focus-visible { outline: 2px solid var(--sk-focus, CanvasText); outline-offset: 2px; }
</style>
