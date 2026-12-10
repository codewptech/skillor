<script setup lang="ts">
import PublicLayout from "~/components/public-shell/PublicLayout.vue";import {reviewScope} from "~/utils/reference-preview";
const config=useRuntimeConfig().public,scope=computed(()=>reviewScope(config.reviewProfile));
const destinations={Learn:"/learn",Articles:"/articles",Careers:"/careers",Projects:"/projects",Webinars:"/webinars"};
const footerGroups=[{label:"Learn & discover",links:[{label:"Learn",to:"/learn"},{label:"Articles",to:"/articles"},{label:"Resources",to:"/resources"}]},{label:"Explore opportunities",links:[{label:"Careers",to:"/careers"},{label:"Projects",to:"/projects"},{label:"Webinars",to:"/webinars"}]}];
const year=useState("copyright-year",()=>new Date().getFullYear());
useHead({htmlAttrs:{lang:"en"},title:"Skillor — Practical education",meta:[{name:"robots",content:"noindex, nofollow"}]});
</script>
<template><NuxtRouteAnnouncer/><PublicLayout :destinations="destinations" :footer-groups="footerGroups" :year="year" :learn-links="[{label:'Resources',to:'/resources'}]" search-action="/search"><div class="review-strip" role="note" :data-review-profile="config.reviewProfile" :data-review-revision="config.reviewRevision" :data-review-source="config.reviewSource"><div class="shell-width review-strip-inner"><span><span class="review-dot" aria-hidden="true"/> Private preview</span><span>Development Reference Content<span v-if="config.reviewProfile!=='combined'"> · {{scope.title}}</span></span></div></div><NuxtPage/></PublicLayout></template>
