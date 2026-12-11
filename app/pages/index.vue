<script setup lang="ts">
import {setResponseStatus} from "h3";
import type {ReferenceHome,ReferenceSection} from "../../shared/reference-view";
import {discovery,homepageSections} from "../../shared/homepage";
import {systems,reviewScope} from "../../shared/reference-presentation";
import ExperienceIcon from "~/components/education/ExperienceIcon.vue";
import LearningIllustration from "~/components/education/LearningIllustration.vue";
import HomeContentSection from "~/components/education/HomeContentSection.vue";
const config=useRuntimeConfig().public,scope=computed(()=>reviewScope(config.reviewProfile));
const {data,error,status,refresh}=await useFetch<ReferenceHome>("/api/v1/reference-preview",{query:{path:"/"},key:"reference-home"});
if(import.meta.server&&error.value){const event=useRequestEvent();if(event)setResponseStatus(event,503);useResponseHeader("cache-control").value="private, no-store"}
const {data:account}=useNuxtData<{reference:boolean}>("content-account");
const items=(section:ReferenceSection)=>data.value?.sections.find(s=>s.section===section)?.items||[];
useHead({title:"Skillor — Understand business. Build practical skills."});
</script>
<template>
<div class="home-page">
  <section class="hero-band" aria-labelledby="hero-heading"><div class="shell-width hero-layout"><div class="hero-copy"><p class="eyebrow"><ExperienceIcon name="courses" :size="20"/> Practical education</p><h1 id="hero-heading">Understand business. <span>Build practical skills.</span></h1><p class="hero-lead">Explore ideas, develop professional understanding and apply your knowledge to real-world situations.</p><div class="action-row"><NuxtLink to="/learn" class="button button-primary">Explore learning<ExperienceIcon name="arrow" :size="18"/></NuxtLink><NuxtLink to="/articles" class="button button-secondary">Read articles<ExperienceIcon name="arrow" :size="18"/></NuxtLink></div></div><LearningIllustration/></div></section>
  <div class="shell-width home-content">
    <section v-if="account?.reference&&config.reviewProfile!=='combined'" class="scope-note" aria-label="Review focus"><div><strong>{{scope.title}}</strong><p>{{scope.description}}</p></div><NuxtLink class="text-action" :to="scope.target">Inspect this scope<ExperienceIcon name="arrow" :size="18"/></NuxtLink></section>
    <section aria-labelledby="explore-heading" class="home-section"><div class="section-heading"><div><p class="eyebrow">Find your direction</p><h2 id="explore-heading">Explore Skillor</h2></div><p>Six independent ways to learn and discover.</p></div><ul class="explore-grid"><li v-for="item in discovery" :key="item.section" :data-system="systems[item.section]"><NuxtLink :to="'/'+item.section" class="explore-link"><span class="category-art"><ExperienceIcon :name="systems[item.section]" :size="44" weight="duotone"/></span><span class="explore-copy"><strong>{{item.title}}</strong><span>{{item.description}}</span></span><ExperienceIcon class="explore-arrow" name="arrow" :size="20"/></NuxtLink></li></ul></section>
    <div v-if="error" class="home-load-state" role="alert"><span>Educational content could not be loaded. Please try again.</span><button class="button button-secondary" type="button" @click="refresh()">Try again</button></div>
    <p v-else-if="status==='pending'" role="status" class="home-compact-state">Loading educational content…</p>
    <HomeContentSection v-for="section in homepageSections" :key="section.section" v-bind="section" :items="items(section.section)" :unavailable="!!error" :loading="status==='pending'"/>
    <section class="home-section guidance-band" aria-labelledby="guidance-heading"><div><p class="eyebrow">Optional support</p><h2 id="guidance-heading">Find your next learning direction</h2><p>Explore educational pathways and professional choices at your own pace.</p></div><NuxtLink class="button button-secondary" to="/guidance">Explore guidance<ExperienceIcon name="arrow" :size="18"/></NuxtLink></section>
  </div>
</div>
</template>
