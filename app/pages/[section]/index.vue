<script setup lang="ts">
import Directory from "~/components/education/Directory.vue";
import DiscoveryForm from "~/components/education/DiscoveryForm.vue";
import Breadcrumbs from "~/components/education/Breadcrumbs.vue";
import Pagination from "~/components/education/Pagination.vue";
import { filterItems, isSection, labels } from "~/utils/review-content";
const route = useRoute();
const section = computed(()=>String(route.params.section));
const title = computed(()=>isSection(section.value)?labels[section.value]:"Search");
const q = computed(()=>typeof route.query.q==="string"?route.query.q:"");
const items = computed(()=>filterItems(q.value,isSection(section.value)?section.value:undefined));
const perPage = 6;
const count=computed(()=>Math.max(1,Math.ceil(items.value.length/perPage)));
const page=computed(()=>Math.min(count.value,Math.max(1,Math.trunc(Number(route.query.page)||1))));
const link=(p:number)=>route.path+"?"+new URLSearchParams({q:q.value,page:String(p)}).toString();
const state=computed(()=>route.query.state==="error"?"error":route.query.state==="loading"?"loading":items.value.length?"success":"empty");
if (!isSection(section.value)&&section.value!=="search") throw createError({statusCode:404,statusMessage:"Not found"});
</script>
<template>
  <Breadcrumbs :ancestors="[{label:'Home',to:'/'}]" :current="title" />
  <header class="directory-intro">
    <h1>{{ title }}</h1>
    <p>{{ section === "search" ? "Search across Skillor sample content." : "Browse sample " + title.toLowerCase() + " content." }}</p>
  </header>
  <Directory :title="section==='search'?'Search results':'Browse '+title" :state="state" :items="items.slice((page-1)*perPage,page*perPage)">
    <template #filters><DiscoveryForm :action="route.path" :label="'Search '+title" :query="q" /></template>
    <template #recovery><NuxtLink :to="route.path">Try again</NuxtLink></template>
    <template #pagination><Pagination :current="page" :total-pages="count" :previous="page>1?link(page-1):undefined" :next="page<count?link(page+1):undefined" /></template>
  </Directory>
</template>

<style scoped>
.directory-intro { padding-block: clamp(1rem, 3vw, 2.5rem); }
.directory-intro h1 { margin: 0; }
.directory-intro p { margin-block-end: 0; color: var(--sk-text-muted, CanvasText); }
</style>
