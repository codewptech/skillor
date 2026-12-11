<script setup lang="ts">
import type {MediaReference} from "../../../shared/reference-view";
const props=defineProps<{attachments?:MediaReference[]}>();
const media=computed(()=>props.attachments?.filter(a=>a.presentation==="IMAGE"||a.presentation==="VIDEO")||[]);
const failed=ref<string[]>([]);
watch(()=>props.attachments,()=>{failed.value=[]});
const source=(id:string)=>"/api/v1/media/"+encodeURIComponent(id);
function markFailed(id:string){if(!failed.value.includes(id))failed.value.push(id)}
</script>
<template><div v-if="media.length" class="educational-media">
 <figure v-for="item in media" :key="item.publicId">
  <p v-if="failed.includes(item.publicId)" role="status">Media unavailable. {{item.description}}</p>
  <img v-else-if="item.presentation==='IMAGE'" :src="source(item.publicId)" :alt="item.description||item.label" loading="lazy" decoding="async" @error="markFailed(item.publicId)">
  <template v-else><video controls playsinline preload="metadata" :aria-label="item.label" :src="source(item.publicId)" @error="markFailed(item.publicId)"/><details><summary>Text alternative</summary><p>{{item.description}}</p></details></template>
  <figcaption>{{item.label}}</figcaption>
 </figure>
</div></template>
<style lang="scss" scoped>
.educational-media{display:grid;gap:var(--sk-space-4);margin-block:var(--sk-space-5);min-width:0}
figure{margin:0;min-width:0}
img,video{display:block;width:auto;max-width:100%;height:auto;border-radius:var(--sk-radius-md)}
video{width:100%;background:var(--sk-color-navy,#142C42)}
figcaption,details{margin-block:var(--sk-space-2);overflow-wrap:anywhere}
summary{cursor:pointer}
</style>
