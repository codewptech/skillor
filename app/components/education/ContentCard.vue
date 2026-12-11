<script setup lang="ts">
import {systemLabels,type ContentSummary} from "./content";import ExperienceIcon from "./ExperienceIcon.vue";
import {formatEventDate,formatBytes,fileFormat,eventLabel} from "~/utils/content-format";
defineProps<{item:ContentSummary}>();
</script>
<template><article class="content-card" :data-system="item.system">
  <div class="content-card-meta"><span class="system-icon"><ExperienceIcon :name="item.kind==='lesson'?'lesson':item.system" :size="24" weight="duotone"/></span><span>{{item.kind==='lesson'?'Lesson':systemLabels[item.system]}}</span></div>
  <h3><NuxtLink :to="item.to">{{item.title}}<ExperienceIcon name="arrow" :size="20"/></NuxtLink></h3>
  <p v-if="item.summary">{{item.summary}}</p><div v-if="item.webinar" class="card-context"><span>{{eventLabel(item.webinar.eventState)}}</span><time v-if="item.webinar.startsAt&&formatEventDate(item.webinar.startsAt,item.webinar.timeZone)" :datetime="item.webinar.startsAt">{{formatEventDate(item.webinar.startsAt,item.webinar.timeZone)}}</time></div><div v-if="item.files?.length" class="card-context"><span v-for="(file,i) in item.files.slice(0,3)" :key="i">{{fileFormat(file.fileName)}} · {{formatBytes(file.size)}}</span><span v-if="item.files.length>3">+{{item.files.length-3}} files</span></div>
</article></template>
