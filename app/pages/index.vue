<script setup lang="ts">
import Directory from "~/components/education/Directory.vue";
import { cards, sectionNames, reviewScope } from "~/utils/reference-preview";
const config=useRuntimeConfig().public;
const scope=computed(()=>reviewScope(config.reviewProfile));
const items=cards();
</script>
<template>
  <section class="reference-hero">
    <p class="reference-kicker">Practical education · Review environment</p>
    <h1>Understand business. Build practical skills.</h1>
    <p>Explore business concepts, professional opportunities and realistic problems across Skillor's independent learning systems.</p>
    <div class="reference-actions"><NuxtLink class="reference-primary" to="/learn">Explore learning</NuxtLink><NuxtLink to="/articles">Read articles</NuxtLink></div>
  </section>
  <section v-if="config.reviewProfile!=='combined'" class="reference-focus" aria-labelledby="focus-heading">
    <h2 id="focus-heading">{{ scope.title }} — review focus</h2><p>{{ scope.description }}.</p><NuxtLink :to="scope.target">Inspect this scope</NuxtLink>
    <p>All current application candidates remain visible. This profile focuses on the nominated implementation rather than an isolated product fork.</p>
  </section>
  <section aria-labelledby="explore-heading"><h2 id="explore-heading">Explore Skillor</h2><ul class="reference-destinations"><li v-for="(label,section) in sectionNames" :key="section"><NuxtLink :to="'/'+section">{{ label }}</NuxtLink></li></ul></section>
  <Directory title="Reference learning and discovery" state="success" :items="items" />
  <section class="reference-focus"><h2>Review boundaries</h2><p>Search operates on isolated reference data. Live publishing, database retrieval, enrolment, sign-in, downloads and event registration are not available in this preview.</p></section>
</template>
