<script setup lang="ts">defineProps<{ items: { label: string; to?: string }[] }>()</script>
<template><nav class="breadcrumbs" aria-label="Breadcrumb"><ol><li v-for="(item,i) in items" :key="i"><NuxtLink v-if="item.to && i<items.length-1" :to="item.to">{{item.label}}</NuxtLink><span v-else aria-current="page">{{item.label}}</span></li></ol></nav></template>
