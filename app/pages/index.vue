<script setup lang="ts">
import Directory from "~/components/education/Directory.vue";
import { allItems } from "~/utils/review-content";
</script>
<template>
  <section class="intro"><h1>Practical business learning</h1><p>Explore business concepts, career paths, and professional skills.</p><NuxtLink to="/learn">Explore learning</NuxtLink></section>
  <Directory title="Explore Skillor" state="success" :items="allItems.filter((_,i)=>i%2===0)" />
</template>
<style scoped>
.intro { background: var(--sk-surface-cool); padding: clamp(1.25rem,4vw,3rem); margin-bottom: 2rem; border-radius: var(--sk-radius-lg, .75rem); }
a { color: var(--sk-action); }
</style>
