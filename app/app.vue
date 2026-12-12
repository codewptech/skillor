<script setup lang="ts">
const config = useRuntimeConfig()
</script>
<template>
  <div><NuxtRouteAnnouncer /><ColourReview v-if="config.public.reviewPublicOnly" /><NuxtWelcome v-else /></div>
</template>
