<script setup lang="ts">
import PublicLayout from "~/components/public-shell/PublicLayout.vue";
import { reviewScope } from "~/utils/reference-preview";
const config=useRuntimeConfig().public;
const scope=computed(()=>reviewScope(config.reviewProfile));
const destinations={Learn:"/learn",Articles:"/articles",Careers:"/careers",Projects:"/projects",Webinars:"/webinars"};
const footerGroups=[{label:"Learning",links:[{label:"Learn",to:"/learn"},{label:"Articles",to:"/articles"},{label:"Resources",to:"/resources"}]},{label:"Explore",links:[{label:"Careers",to:"/careers"},{label:"Projects",to:"/projects"},{label:"Webinars",to:"/webinars"}]}];
useHead({htmlAttrs:{lang:"en"},title:"Skillor — Private reference review",meta:[{name:"robots",content:"noindex, nofollow"}]});
</script>
<template>
  <NuxtRouteAnnouncer />
  <PublicLayout :destinations="destinations" :footer-groups="footerGroups" :year="2026" :learn-links="[{label:'Resources',to:'/resources'}]" search-action="/search">
    <div class="reference-notice" role="note" :data-review-profile="config.reviewProfile" :data-review-revision="config.reviewRevision" :data-review-source="config.reviewSource"><strong>{{ scope.title }}</strong> · Development Reference Content · Private preview</div>
    <div class="reference-container"><NuxtPage /></div>
  </PublicLayout>
</template>
