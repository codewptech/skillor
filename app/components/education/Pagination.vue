<script setup lang="ts">
defineProps<{ current: number; totalPages: number; previous?: string; next?: string }>();
</script>

<template>
  <nav v-if="totalPages > 1" aria-label="Pagination">
    <NuxtLink v-if="previous" :to="previous" rel="prev">Previous page</NuxtLink>
    <span>Page {{ current }} of {{ totalPages }}</span>
    <NuxtLink v-if="next" :to="next" rel="next">Next page</NuxtLink>
  </nav>
</template>

<style scoped>
nav { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sk-space-4, 1rem); }
a { color: var(--sk-action, LinkText); }
a:focus-visible { outline: 2px solid var(--sk-focus, CanvasText); outline-offset: 2px; }
</style>
