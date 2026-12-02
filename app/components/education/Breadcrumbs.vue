<script setup lang="ts">
import type { ContentLink } from "./content";
defineProps<{ ancestors: readonly ContentLink[]; current: string }>();
</script>

<template>
  <nav aria-label="Breadcrumb">
    <ol>
      <li v-for="item in ancestors" :key="item.to"><NuxtLink :to="item.to">{{ item.label }}</NuxtLink></li>
      <li aria-current="page">{{ current }}</li>
    </ol>
  </nav>
</template>

<style scoped>
ol { display: flex; flex-wrap: wrap; gap: .5rem; padding: 0; list-style: none; }
li + li::before { content: "/ " / ""; }
a { color: var(--sk-action, LinkText); }
a:focus-visible { outline: 2px solid var(--sk-focus, CanvasText); outline-offset: 2px; }
</style>
