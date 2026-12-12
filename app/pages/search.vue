<script setup lang="ts">
import {domains} from '~~/shared/content/domains'
const route=useRoute()
const q=ref(typeof route.query.q==='string'?route.query.q:'')
const type=ref(typeof route.query.type==='string'?route.query.type:'')
watch(()=>route.fullPath,()=>{q.value=typeof route.query.q==='string'?route.query.q:'';type.value=typeof route.query.type==='string'?route.query.type:''})
function submit(){navigateTo({path:'/search',query:{...(q.value.trim()?{q:q.value.trim().slice(0,200)}:{}),...(type.value?{type:type.value}:{})}})}
useSeoMeta({title:'Search Skillor'})
</script>
<template><div class="sk-container directory-page"><AppBreadcrumb :items="[{label:'Home',to:'/'},{label:'Search'}]"/><h1>Search Skillor</h1><form class="directory-controls" role="search" @submit.prevent="submit"><label class="sr-only" for="results-search">Search all content</label><div class="field-row"><input id="results-search" v-model="q" type="search" maxlength="200" placeholder="Search Skillor"><button class="button" type="submit">Search</button></div><label class="sort-control">Content type <select v-model="type" @change="submit"><option value="">All content types</option><option v-for="d in domains" :key="d.key" :value="d.key">{{d.singular}}</option><option value="lesson">Lesson</option></select></label></form><div class="catalogue-unavailable" role="status"><strong>Search service not connected yet</strong><p>The published-content index is not configured in this build. You can still explore the learning directories.</p></div></div></template>
