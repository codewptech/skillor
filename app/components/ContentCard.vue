<script setup lang="ts">
import {domains,contentPath,type Domain,type DiscoveryRecord} from '~~/shared/content/domains'
const props=defineProps<{domain:Domain;record:DiscoveryRecord;featured?:boolean}>()
const d=computed(()=>domains.find(x=>x.key===props.domain)!)
</script>
<template><NuxtLink :to="contentPath(domain,record.publicId,record.slug)" class="content-card" :class="['accent-'+domain,{'featured-card':featured}]"><span class="icon-tile"><AppIcon :name="d.icon"/></span><span class="content-card-copy"><span v-if="record.categories.length" class="category-caption">{{record.categories.map(x=>x.label).join(' · ')}}</span><strong>{{record.title}}</strong><span>{{record.summary}}</span></span><AppIcon name="arrow-right" class="card-arrow"/></NuxtLink></template>
