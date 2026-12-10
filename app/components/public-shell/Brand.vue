<script setup lang="ts">
defineProps<{symbolSrc?:string}>();
</script>
<template><NuxtLink class="brand-mark" to="/" aria-label="Skillor home"><img v-if="symbolSrc" :src="symbolSrc" alt="" width="34" height="34"><span>Skill<strong>or</strong></span></NuxtLink></template>
