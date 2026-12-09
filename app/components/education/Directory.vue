<script setup lang="ts">
import ContentCard from "./ContentCard.vue";
import type { ContentSummary } from "./content";

defineProps<{
  title: string;
  state: "loading" | "empty" | "error" | "success";
  items: readonly ContentSummary[];
  errorMessage?: string;
}>();
const headingId = useId();
</script>

<template>
  <section class="directory" :aria-labelledby="headingId">
    <h2 :id="headingId">{{ title }}</h2>
    <slot name="filters" />
    <p class="feedback" v-if="state === 'loading'" role="status">Loading content…</p>
    <p class="feedback" v-else-if="state === 'error'" role="alert">{{ errorMessage || "Content could not be loaded." }}</p>
    <p class="feedback" v-else-if="state === 'empty'" role="status">No matching content.</p>
    <ul v-else class="grid">
      <li v-for="item in items" :key="item.to"><ContentCard :item="item" /></li>
    </ul>
    <slot v-if="state === 'error'" name="recovery" />
    <slot v-if="state === 'success'" name="pagination" />
  </section>
</template>

<style scoped>
.directory { max-inline-size: var(--sk-container-standard, 100%); margin-inline: auto; }
.feedback { padding: var(--sk-space-4, 1rem); background: var(--sk-surface-cool, Canvas); border-radius: var(--sk-radius-md, .5rem); }
[role="alert"] { background: var(--sk-error-surface, Canvas); color: var(--sk-error, CanvasText); }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--sk-card-min-width, 17rem)), 1fr)); gap: var(--sk-space-4, 1rem); list-style: none; padding: 0; }
</style>
