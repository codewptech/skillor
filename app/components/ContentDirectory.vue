<script setup lang="ts">
import {domains,type Domain,type DirectoryResult} from '~~/shared/content/domains'
const props=defineProps<{domain:Domain}>()
const d=computed(()=>domains.find(x=>x.key===props.domain)!)
const route=useRoute()
const str=(v:unknown)=>typeof v==='string'?v:''
const q=ref(str(route.query.q)),category=ref(str(route.query.category)),sort=ref(route.query.sort==='title'?'title':'latest')
const page=computed(()=>Math.max(1,Math.min(500,Number(str(route.query.page))||1)))
const query=computed(()=>({q:str(route.query.q),category:str(route.query.category),sort:str(route.query.sort),page:String(page.value)}))
const {data,status,error,refresh}=await useFetch<DirectoryResult>(()=>'/api/v1/discovery/'+props.domain,{query})
const records=computed(()=>data.value?.records||[])
const featured=computed(()=>page.value===1&&!query.value.q&&!query.value.category&&query.value.sort!=='title'?records.value[0]:undefined)
const remaining=computed(()=>featured.value?records.value.slice(1):records.value)
watch(()=>route.fullPath,()=>{q.value=str(route.query.q);category.value=str(route.query.category);sort.value=route.query.sort==='title'?'title':'latest'})
function apply(n=1){navigateTo({path:route.path,query:{...(q.value.trim()?{q:q.value.trim().slice(0,200)}:{}),...(category.value?{category:category.value}:{}),...(sort.value==='title'?{sort:'title'}:{}),...(n>1?{page:String(n)}:{})}})}
function clear(){q.value='';category.value='';sort.value='latest';apply()}
</script>
<template><div class="sk-container directory-page" :class="'accent-'+domain">
<AppBreadcrumb :items="[{label:'Home',to:'/'},{label:d.label}]"/>
<section class="directory-banner"><div><h1>{{d.title}}</h1><p>{{d.description}}</p></div><span class="icon-tile banner-icon"><AppIcon :name="d.icon"/></span></section>
<form class="directory-controls" role="search" @submit.prevent="apply()"><label class="sr-only" for="directory-search">Search {{d.label}}</label><div class="field-row"><input id="directory-search" type="search" v-model="q" maxlength="200" :placeholder="'Search '+d.label.toLowerCase()"><button class="button" type="submit"><AppIcon name="magnifying-glass-bold"/><span>Search</span></button></div><label class="sort-control">Category <select v-model="category" @change="apply()"><option value="">All categories</option><option v-for="c in data?.categories||[]" :key="c.id" :value="c.id">{{c.label}}</option></select></label></form>
<ContentCard v-if="featured&&!error" :domain="domain" :record="featured" featured/>
<div class="section-heading"><h2>Explore {{d.label.toLowerCase()}}</h2><label class="sort-control">Sort <select v-model="sort" @change="apply()"><option value="latest">Latest first</option><option value="title">Title A–Z</option></select></label></div>
<p v-if="status==='pending'" role="status">Loading published content…</p>
<div v-else-if="error" class="catalogue-unavailable" role="status"><strong>Content temporarily unavailable</strong><p>The published-content service is unavailable for this build.</p><button type="button" class="text-action" @click="refresh()">Try again</button></div>
<div v-else-if="!records.length" class="catalogue-unavailable" role="status"><strong>{{query.q||query.category?'No matching content':'No published content yet'}}</strong><button v-if="query.q||query.category" type="button" class="text-action" @click="clear">Clear filters</button></div>
<div v-else class="directory-grid"><ContentCard v-for="record in remaining" :key="record.publicId" :domain="domain" :record="record"/></div>
<nav v-if="!error&&(data?.total||0)>12" class="pagination" aria-label="Directory pages"><button type="button" class="button button-outline" :disabled="page<=1" @click="apply(page-1)">Previous</button><span>Page {{page}}</span><button type="button" class="button button-outline" :disabled="page*12>=(data?.total||0)||page>=500" @click="apply(page+1)">Next</button></nav>
</div></template>
