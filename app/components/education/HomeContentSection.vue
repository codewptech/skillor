<script setup lang="ts">
import type {ReferenceCard,ReferenceSection} from "../../../shared/reference-view";
import {systems} from "../../../shared/reference-presentation";
import ContentCard from "./ContentCard.vue";
import ExperienceIcon from "./ExperienceIcon.vue";
defineProps<{section:ReferenceSection;title:string;description:string;action:string;items:readonly ReferenceCard[];unavailable?:boolean;loading?:boolean}>();
</script>
<template>
<section class="home-section home-discovery-section" :data-home-section="section" :aria-labelledby="'home-'+section" :data-system="systems[section]">
  <div class="section-heading home-section-heading"><div class="home-heading-copy"><h2 :id="'home-'+section">{{title}}</h2><p>{{description}}</p></div><NuxtLink class="text-action" :to="'/'+section">{{action}}<ExperienceIcon name="arrow" :size="18"/></NuxtLink></div>
  <p v-if="loading" class="home-compact-state" aria-busy="true"><ExperienceIcon name="info" :size="20" weight="regular"/><span>Loading {{title.toLowerCase()}}…</span></p>
  <div v-else-if="items.length" class="home-item-grid" :class="{'single-item':items.length===1}"><ContentCard v-for="item in items" :key="item.to" :item="item"/></div>
  <p v-else class="home-compact-state"><ExperienceIcon :name="unavailable?'info':section==='webinars'?'calendar':'info'" :size="20" weight="regular"/><span>{{unavailable?'Preview data is temporarily unavailable.':section==='webinars'?'No upcoming sessions are scheduled in this reference preview.':'No reference items are available in this section yet.'}} <NuxtLink v-if="section==='webinars'&&!unavailable" to="/webinars">Explore session outlines</NuxtLink></span></p>
</section>
</template>
