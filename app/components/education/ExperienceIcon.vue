<script setup lang="ts">
import {PhArrowRight,PhCaretRight,PhCaretDown,PhMagnifyingGlass,PhList,PhX,PhBookOpen,PhArticle,PhBriefcase,PhChartBar,PhVideoCamera,PhFiles,PhCheckCircle,PhGraduationCap,PhGlobe,PhArrowLeft,PhLockKey,PhCalendarBlank,PhFileText,PhInfo,PhPlayCircle,PhEnvelopeSimple,PhYoutubeLogo,PhInstagramLogo,PhFacebookLogo,PhLinkedinLogo} from "@phosphor-icons/vue";
const props=defineProps<{name:string;size?:number;weight?:"regular"|"bold"|"duotone"}>();
const icons={arrow:PhArrowRight,chevron:PhCaretRight,down:PhCaretDown,search:PhMagnifyingGlass,menu:PhList,close:PhX,courses:PhBookOpen,articles:PhArticle,careers:PhBriefcase,projects:PhChartBar,webinars:PhVideoCamera,resources:PhFiles,check:PhCheckCircle,lesson:PhGraduationCap,globe:PhGlobe,back:PhArrowLeft,lock:PhLockKey,calendar:PhCalendarBlank,file:PhFileText,info:PhInfo,play:PhPlayCircle,mail:PhEnvelopeSimple,YouTube:PhYoutubeLogo,Instagram:PhInstagramLogo,Facebook:PhFacebookLogo,LinkedIn:PhLinkedinLogo};
const icon=computed(()=>icons[props.name as keyof typeof icons]||PhInfo);
</script>
<template><component :is="icon" :size="size||22" :weight="weight||'bold'" aria-hidden="true" focusable="false"/></template>
