<script setup lang="ts">
import Directory from "~/components/education/Directory.vue";
import DiscoveryForm from "~/components/education/DiscoveryForm.vue";
import Breadcrumbs from "~/components/education/Breadcrumbs.vue";
import Reading from "~/components/education/Reading.vue";
import Pagination from "~/components/education/Pagination.vue";
import { cards, findEntry, sectionFromPath, sectionNames, systems } from "~/utils/reference-preview";
definePageMeta({key:route=>route.path});
const route=useRoute();
const section=sectionFromPath(route.path.split("/")[1]||"");
const search=route.path==="/search";
const directory=!!section&&route.path==="/"+section;
const entry=findEntry(route.path);
if(!search&&!directory&&!entry)throw createError({statusCode:404,statusMessage:"Reference page not found"});
const query=computed(()=>typeof route.query.q==="string"?route.query.q.slice(0,200):"");
const filter=computed(()=>search&&typeof route.query.type==="string"&&Object.values(systems).includes(route.query.type as typeof systems[keyof typeof systems])?route.query.type:"");
const result=computed(()=>cards(section,query.value,filter.value));
const totalPages=computed(()=>Math.max(1,Math.ceil(result.value.length/6)));
const current=computed(()=>{const n=typeof route.query.page==="string"?Number(route.query.page):1;return Number.isInteger(n)&&n>0?Math.min(n,totalPages.value):1;});
const shown=computed(()=>result.value.slice((current.value-1)*6,current.value*6));
const pageLink=(n:number)=>{const p=new URLSearchParams();if(query.value)p.set("q",query.value);if(filter.value)p.set("type",filter.value);p.set("page",String(n));return route.path+"?"+p.toString();};
const title=entry?.title||(search?"Search Skillor":sectionNames[section!]);
const options=Object.entries(systems).map(([k,value])=>({value,label:sectionNames[k as keyof typeof sectionNames]}));
useHead({title:title+" | Skillor reference review"});
</script>
<template>
  <div>
    <Breadcrumbs :ancestors="entry ? [{label:'Home',to:'/'},{label:sectionNames[entry.section],to:'/'+entry.section}] : [{label:'Home',to:'/'}]" :current="title" />
    <h1>{{ title }}</h1>
    <template v-if="entry">
      <p class="reference-lead">{{ entry.summary }}</p>
      <Reading :headings="[{id:'understand',label:'Understand the concept'},{id:'apply',label:'Practical application'}]"><h2 id="understand">Understand the concept</h2><p>{{ entry.paragraphs[0] }}</p><h2 id="apply">Practical application</h2><p>{{ entry.paragraphs[1] }}</p></Reading>
      <p class="reference-focus">Development Reference Content. Protected learning, practice, registration and downloads are not connected.</p>
    </template>
    <template v-else>
      <p>Browse isolated reference records. Results do not represent a live content database.</p>
      <Directory title="Results" :state="result.length?'success':'empty'" :items="shown">
        <template #filters><DiscoveryForm :action="route.path" :label="search?'Search all reference content':'Search this section'" :query="query" :filters="search?[{name:'type',label:'Content type',value:filter,options}]:[]" /><p><NuxtLink :to="route.path">Reset search</NuxtLink> · {{ result.length }} results</p></template>
        <template #pagination><Pagination :current="current" :total-pages="totalPages" :previous="current>1?pageLink(current-1):undefined" :next="current<totalPages?pageLink(current+1):undefined" /></template>
      </Directory>
    </template>
  </div>
</template>
