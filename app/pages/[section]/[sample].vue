<script setup lang="ts">
import Breadcrumbs from "~/components/education/Breadcrumbs.vue";
import Reading from "~/components/education/Reading.vue";
import RelatedContent from "~/components/education/RelatedContent.vue";
import { allItems, isSection, labels } from "~/utils/review-content";
const route=useRoute();
const section=computed(()=>String(route.params.section));
const item=computed(()=>allItems.find(i=>i.to===route.path));
if(!isSection(section.value)||!item.value) throw createError({statusCode:404,statusMessage:"Sample not found"});
const label=computed(()=>isSection(section.value)?labels[section.value]:section.value);
const related=computed(()=>allItems.filter(i=>i.system===item.value?.system&&i.to!==item.value?.to));
</script>
<template>
  <div v-if="item">
    <Breadcrumbs :ancestors="[{label:'Home',to:'/'},{label,to:'/'+section}]" :current="item.title"/>
    <Reading :headings="[{id:'overview',label:'Overview'},{id:'example',label:'Example'}]">
      <h1>{{item.title}}</h1>
      <p>This is illustrative review content, not an approved educational publication.</p>
      <h2 id="overview">Overview</h2><p>{{item.summary}}</p>
      <h2 id="example">Example</h2><p>Consider a small business that wants to understand its customers. What information would help it make a better decision? Different approaches can be reasonable depending on evidence and constraints.</p>
    </Reading>
    <RelatedContent :items="related" />
  </div>
</template>
