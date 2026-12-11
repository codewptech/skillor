<script setup lang="ts">
import {Markdown,type NodeTransform} from "@comark/vue";
import security from "@comark/vue/plugins/security";
defineProps<{value:string}>();
const allowed=["p","h1","h2","h3","h4","h5","h6","strong","em","del","blockquote","ul","ol","li","pre","code","table","thead","tbody","tr","th","td","hr","br","a"];
const plugins=[security({allowedTags:allowed,allowedProtocols:["https","mailto"],allowDataImages:false})];
// Do not permit arbitrary Vue components, style, id, event bindings, tag selectors,
// or resolved object-valued props. No external media until the shared media contract.
function safeLink(value:unknown){if(typeof value!=="string"||/[\\\s\u0000-\u001f\u007f]/.test(value)||value.startsWith("//"))return;try{const url=new URL(value,"https://skillor.invalid");if(url.protocol==="https:"&&!url.username&&!url.password||url.protocol==="mailto:")return value}catch{}}
const transform:NodeTransform=({tag,props})=>{
 const native=allowed.includes(tag)?(tag==="h1"?"h2":tag):"span",safe:Record<string,unknown>={};
 if(native==="a"){const href=safeLink(props.href);if(href)safe.href=href}
 if(native==="ol"&&typeof props.start==="number"&&Number.isSafeInteger(props.start)&&props.start>=1)safe.start=props.start;
 return {tag:native,props:safe}
};
</script>
<template><div class="educational-markdown"><Markdown :value="value" :plugins="plugins" :transform-node="transform"/></div></template>
