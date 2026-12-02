<script setup lang="ts">
import ContentCard from "./ContentCard.vue";
import type { ContentSummary } from "./content";

defineProps<{ items: readonly ContentSummary[] }>();
const headingId = useId();
</script>

<template>
  <aside v-if="items.length" :aria-labelledby="headingId">
    <h2 :id="headingId">Related content</h2>
    <ul>
      <li v-for="item in items" :key="item.to"><ContentCard :item="item" /></li>
    </ul>
  </aside>
</template>

<style scoped>
ul { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: var(--sk-space-4, 1rem); padding: 0; list-style: none; }
</style>
