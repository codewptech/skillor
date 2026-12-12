<script setup lang="ts">
const main = ref<HTMLElement>()
function skip(event:MouseEvent) { event.preventDefault(); main.value?.focus(); main.value?.scrollIntoView({block:'start'}) }
</script>
<template>
  <NuxtRouteAnnouncer />
  <a class="skip-link" href="#main-content" @click="skip">Skip to main content</a>
  <AppHeader/>
  <main id="main-content" ref="main" tabindex="-1"><NuxtPage /></main>
  <AppFooter/>
</template>
