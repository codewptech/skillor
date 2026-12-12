<script setup lang="ts">
import {domains,type DiscoveryRecord} from '~~/shared/content/domains'
const route=useRoute()
const str=(v:unknown)=>typeof v==='string'?v:''
const q=ref(str(route.query.q)),type=ref(str(route.query.type))
const page=computed(()=>Math.min(10,Math.max(1,Number(str(route.query.page))||1)))
const query=computed(()=>({q:str(route.query.q),type:str(route.query.type),page:String(page.value)}))
const {data,status,error,refresh}=await useFetch<{records:(DiscoveryRecord&{type:string;path:string})[];total:number}>('/api/v1/search',{query})
watch(()=>route.fullPath,()=>{q.value=str(route.query.q);type.value=str(route.query.type)})
function submit(n=1){navigateTo({path:'/search',query:{...(q.value.trim()?{q:q.value.trim().slice(0,200)}:{}),...(type.value?{type:type.value}:{}),...(n>1?{page:String(n)}:{})}})}
useSeoMeta({title:'Search Skillor'})
</script>
<template><div class="sk-container directory-page"><AppBreadcrumb :items="[{label:'Home',to:'/'},{label:'Search'}]"/><h1>Search Skillor</h1><form class="directory-controls" role="search" @submit.prevent="submit()"><label class="sr-only" for="results-search">Search all content</label><div class="field-row"><input id="results-search" v-model="q" type="search" maxlength="200" placeholder="Search Skillor"><button class="button" type="submit">Search</button></div><label class="sort-control">Content type <select v-model="type" @change="submit()"><option value="">All content types</option><option v-for="d in domains" :key="d.key" :value="d.key">{{d.singular}}</option><option value="lesson">Lesson</option></select></label></form>
<p v-if="!query.q">Enter a search term to explore published content.</p><p v-else-if="status==='pending'" role="status">Searching…</p><div v-else-if="error" class="catalogue-unavailable" role="status"><strong>Search temporarily unavailable</strong><button class="text-action" @click="refresh()">Try again</button></div><p v-else-if="!data?.records.length" role="status">No matching published content.</p><div v-else class="search-results"><NuxtLink v-for="r in data.records" :key="r.type+r.publicId" :to="r.path" class="content-card"><span class="content-card-copy"><span class="category-caption">{{domains.find(d=>d.key===r.type)?.singular||'Lesson'}}</span><strong>{{r.title}}</strong><span>{{r.summary}}</span></span><AppIcon name="arrow-right"/></NuxtLink></div><nav v-if="!error&&(data?.total||0)>12" class="pagination" aria-label="Search pages"><button class="button button-outline" :disabled="page<=1" @click="submit(page-1)">Previous</button><span>Page {{page}}</span><button class="button button-outline" :disabled="page*12>=(data?.total||0)||page>=10" @click="submit(page+1)">Next</button></nav></div></template>
