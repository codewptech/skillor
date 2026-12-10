<script setup lang="ts">
defineProps<{ current: number; totalPages: number; previous?: string; next?: string }>();
</script>

<template>
  <nav v-if="totalPages > 1" aria-label="Pagination">
    <NuxtLink class="control control--secondary" v-if="previous" :to="previous" rel="prev">Previous page</NuxtLink>
    <span>Page {{ current }} of {{ totalPages }}</span>
    <NuxtLink class="control control--secondary" v-if="next" :to="next" rel="next">Next page</NuxtLink>
  </nav>
</template>

<style scoped src="./controls.css"></style>
<style scoped>
nav { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sk-space-4, 1rem); }
span { color: var(--sk-text-muted, CanvasText); }
</style>
