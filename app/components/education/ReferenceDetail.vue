<script setup lang="ts">
import type {ReferenceDetail} from "../../../shared/reference-view";
import {sectionNames} from "../../../shared/reference-presentation";
import ExperienceIcon from "./ExperienceIcon.vue";import ReferenceBlocks from "./ReferenceBlocks.vue";import RelatedContent from "./RelatedContent.vue";
defineProps<{view:ReferenceDetail}>();
</script>
<template><div class="detail-view" :data-system="view.system" :class="'detail-'+view.section">
  <header class="detail-heading"><p class="eyebrow"><span class="system-icon"><ExperienceIcon :name="view.system" :size="24" weight="duotone"/></span>{{sectionNames[view.section]}}</p><h1>{{view.title}}</h1><p class="page-lead">{{view.summary}}</p></header>
  <div v-if="view.section==='webinars'" class="context-panel"><ExperienceIcon name="calendar" :size="28" weight="duotone"/><div><strong>Reference session outline</strong><p>No verified schedule, registration or recording is available for this sample.</p></div></div>
  <div v-if="view.section==='projects'" class="context-panel"><ExperienceIcon name="projects" :size="28" weight="duotone"/><div><strong>Work through a practical task</strong><p>Use your own tools and explain your reasoning. No submission or grading is required.</p></div></div>
  <div v-if="view.section==='resources'" class="context-panel"><ExperienceIcon name="file" :size="28" weight="duotone"/><div><strong>Reference material overview</strong><p>No actual downloadable file has been published in this preview.</p></div></div>
  <div class="detail-grid"><article class="detail-prose" :class="{'editorial-prose':view.section==='articles'}"><ReferenceBlocks :blocks="view.blocks"/></article><aside class="detail-aside"><nav aria-label="On this page"><h2>{{view.section==='careers'?'In this guide':view.section==='projects'?'Project navigation':view.section==='articles'?'In this article':'On this page'}}</h2><ul><li v-for="block in view.blocks" :key="block.id"><a :href="'#'+block.id">{{block.title}}</a></li></ul></nav><NuxtLink v-if="view.section==='articles'" class="text-action" to="/guidance">Need guidance?<ExperienceIcon name="arrow" :size="18"/></NuxtLink></aside></div>
  <RelatedContent :items="view.related"/>
</div></template>
