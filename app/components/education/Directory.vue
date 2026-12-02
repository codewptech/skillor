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
    <p v-if="state === 'loading'" role="status">Loading content…</p>
    <p v-else-if="state === 'error'" role="alert">{{ errorMessage || "Content could not be loaded." }}</p>
    <p v-else-if="state === 'empty'" role="status">No matching content.</p>
    <ul v-else class="grid">
      <li v-for="item in items" :key="item.to"><ContentCard :item="item" /></li>
    </ul>
    <slot v-if="state === 'error'" name="recovery" />
    <slot v-if="state === 'success'" name="pagination" />
  </section>
</template>

<style scoped>
.directory { max-inline-size: var(--sk-container-standard, 100%); margin-inline: auto; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: var(--sk-space-4, 1rem); list-style: none; padding: 0; }
</style>
