<script setup lang="ts">
const props = defineProps<{ name: string }>()
// Trusted, version-pinned local SVG source only. No user-provided markup.
const icons = import.meta.glob('~/assets/icons/*.svg', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>
const markup = computed(() => Object.entries(icons).find(([path]) => path.endsWith('/' + props.name + '.svg'))?.[1] || '')
</script>
<template><span class="sk-icon" aria-hidden="true" v-html="markup" /></template>
