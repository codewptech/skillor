<script setup lang="ts">
defineProps<{ headings?: readonly { id: string; label: string }[] }>();
</script>

<template>
  <div class="reading">
    <nav v-if="headings?.length" aria-label="On this page">
      <ol>
        <li v-for="heading in headings" :key="heading.id"><a :href="'#' + heading.id">{{ heading.label }}</a></li>
      </ol>
    </nav>
    <article><slot /></article>
  </div>
</template>

<style scoped>
.reading { font-family: "Source Serif 4", Georgia, serif; max-inline-size: min(var(--sk-container-reading, 47.5rem), 70ch); margin-inline: auto; overflow-wrap: anywhere; }
a { color: var(--sk-action, LinkText); }
a:focus-visible { outline: 2px solid var(--sk-focus, CanvasText); outline-offset: 2px; }
</style>
