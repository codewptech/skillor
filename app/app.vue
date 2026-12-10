<script setup lang="ts">
import SkipToMain from "~/components/public-shell/SkipToMain.vue";
import PublicLayout from "~/components/public-shell/PublicLayout.vue";
import Brand from "~/components/public-shell/Brand.vue";
import {primaryDestinations,learningLinks,footerGroups} from "~/components/public-shell/navigation";
import {reviewScope} from "../shared/reference-presentation";
const config=useRuntimeConfig().public,route=useRoute(),scope=computed(()=>reviewScope(config.reviewProfile));
const classroom=computed(()=>/^\/learn\/[^/]+\/[^/]+\/lessons\//.test(route.path));
const year=useState("copyright-year",()=>new Date().getFullYear());
const mainId=useId();
useHead({htmlAttrs:{lang:"en"},title:"Skillor — Practical education",meta:[{name:"robots",content:"noindex, nofollow"}]});
</script>
<template>
  <NuxtRouteAnnouncer/>
  <div v-if="classroom" class="classroom-shell">
    <SkipToMain :target="mainId"/>
    <header class="classroom-top"><div class="classroom-width classroom-top-inner"><Brand/><span class="classroom-label">Classroom</span><NuxtLink to="/learn" class="text-action">All courses</NuxtLink></div></header>
    <main :id="mainId" tabindex="-1"><NuxtPage/></main>
    <div class="classroom-width preview-disclaimer">Private preview · Development Reference Content</div>
  </div>
  <PublicLayout v-else :destinations="primaryDestinations" :footer-groups="footerGroups" :year="year" :learn-links="learningLinks" search-action="/search">
    <NuxtPage/>
  </PublicLayout>
  <div class="review-status" role="note" :data-review-profile="config.reviewProfile" :data-review-revision="config.reviewRevision" :data-review-source="config.reviewSource"><div class="shell-width"><span>Private preview · Development Reference Content</span><span v-if="config.reviewProfile!=='combined'">{{scope.title}}</span></div></div>
</template>
