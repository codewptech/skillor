<script setup lang="ts">
defineProps<{ symbolSrc?: string }>();
</script>

<template>
  <NuxtLink class="brand" to="/" aria-label="Skillor home">
    <img v-if="symbolSrc" :src="symbolSrc" alt="" width="40" height="40">
    <span>Skill<strong>or</strong></span>
  </NuxtLink>
</template>

<style scoped>
.brand {
  display: inline-flex;
  align-items: center;
  gap: var(--sk-space-2, .5rem);
  color: var(--sk-heading, CanvasText);
  font-family: Inter, system-ui, sans-serif;
  font-size: clamp(1.5rem, 1.3125rem + .75vw, 1.875rem);
  font-weight: 600;
  text-decoration: none;
}
.brand img { inline-size: clamp(2rem, 5vw, 2.5rem); block-size: auto; }
.brand strong { color: var(--sk-action, LinkText); font-size: 1.08em; font-weight: 750; }
.brand:focus-visible { outline: 2px solid var(--sk-focus, CanvasText); outline-offset: 2px; }
</style>
