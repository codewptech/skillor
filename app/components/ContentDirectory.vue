<script setup lang="ts">
import { domains, type Domain } from '~~/shared/content/domains'
const props=defineProps<{domain:Domain}>()
const d=computed(()=>domains.find(x=>x.key===props.domain)!)
const route=useRoute()
const q=ref(typeof route.query.q==='string'?route.query.q:'')
const sort=ref(typeof route.query.sort==='string'&&route.query.sort==='title'?'title':'latest')
const queryText=computed(()=>typeof route.query.q==='string'?route.query.q:'')
watch(()=>route.fullPath,()=>{q.value=typeof route.query.q==='string'?route.query.q:'';sort.value=route.query.sort==='title'?'title':'latest'})
function apply(){navigateTo({path:route.path,query:{...(q.value.trim()?{q:q.value.trim().slice(0,200)}:{}),...(sort.value==='title'?{sort:'title'}:{})}})}
function clear(){q.value='';sort.value='latest';apply()}
</script>
<template><div class="sk-container directory-page" :class="'accent-'+domain">
<AppBreadcrumb :items="[{label:'Home',to:'/'},{label:d.label}]"/>
<section class="directory-banner"><div><h1>{{d.title}}</h1><p>{{d.description}}</p></div><span class="icon-tile banner-icon"><AppIcon :name="d.icon"/></span></section>
<form class="directory-controls" role="search" @submit.prevent="apply"><label class="sr-only" for="directory-search">Search {{d.label}}</label><div class="field-row"><input id="directory-search" type="search" v-model="q" maxlength="200" :placeholder="'Search '+d.label.toLowerCase()"><button class="button" type="submit"><AppIcon name="magnifying-glass-bold"/><span>Search</span></button></div><label class="sort-control">Sort <select v-model="sort" @change="apply"><option value="latest">Latest first</option><option value="title">Title A–Z</option></select></label></form>
<div class="section-heading"><h2>Explore {{d.label.toLowerCase()}}</h2><button v-if="queryText" type="button" class="text-action" @click="clear">Clear search</button></div>
<div class="catalogue-unavailable" role="status"><strong>Catalogue not connected yet</strong><p>The published-content service is not configured for this build. No example or unpublished record is being presented as real content.</p><NuxtLink v-if="queryText" :to="{path:'/search',query:{q:queryText}}">Search everywhere</NuxtLink></div>
</div></template>
