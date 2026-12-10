<script setup lang="ts">
import {systemLabels,type ContentSummary} from "./content";import ExperienceIcon from "./ExperienceIcon.vue";
defineProps<{item:ContentSummary}>();
</script>
<template><article class="content-card" :data-system="item.system">
  <div class="content-card-meta"><span class="system-icon"><ExperienceIcon :name="item.kind==='lesson'?'lesson':item.system" :size="24" weight="duotone"/></span><span>{{item.kind==='lesson'?'Lesson':systemLabels[item.system]}}</span></div>
  <h3><NuxtLink :to="item.to">{{item.title}}<ExperienceIcon name="arrow" :size="20"/></NuxtLink></h3>
  <p v-if="item.summary">{{item.summary}}</p>
</article></template>
