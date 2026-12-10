<script setup lang="ts">
import type {ReferenceModule} from "../../../shared/reference-view";
import ExperienceIcon from "./ExperienceIcon.vue";
defineProps<{modules:readonly ReferenceModule[];selected?:string}>();
</script>
<template><div class="curriculum-list"><details v-for="(module,index) in modules" :key="module.title" :open="selected?module.lessons.some(l=>l.to===selected):index===0"><summary><span class="module-index">{{String(index+1).padStart(2,'0')}}</span><span class="module-name"><strong>{{module.title}}</strong><small>{{module.lessons.length}} {{module.lessons.length===1?'lesson':'lessons'}}</small></span><ExperienceIcon name="down" :size="20"/></summary><ol><li v-for="lesson in module.lessons" :key="lesson.to"><NuxtLink :to="lesson.to" :aria-current="selected===lesson.to?'page':undefined" :class="{'selected-lesson':selected===lesson.to}"><ExperienceIcon name="lesson" :size="22" weight="regular"/><span>{{lesson.title}}</span><ExperienceIcon name="chevron" :size="18"/></NuxtLink></li></ol></details></div></template>
