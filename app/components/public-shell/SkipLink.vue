<script setup lang="ts">
import ExperienceIcon from "../education/ExperienceIcon.vue";
const props=defineProps<{target:string}>();
async function activate(event:MouseEvent){
  const main=document.getElementById(props.target);
  if(!main)return;
  event.preventDefault();
  main.focus({preventScroll:true});
  await nextTick();
  main.scrollIntoView({block:"start",behavior:"instant"});
}
</script>
<template><div class="skip-row"><a class="skip-link" :href="'#'+target" @click="activate">Skip to main content<ExperienceIcon name="arrow" :size="16" weight="regular"/></a></div></template>
