<script setup lang="ts">
import SkipLink from "~/components/public-shell/SkipLink.vue";
import PublicLayout from "~/components/public-shell/PublicLayout.vue";
import Brand from "~/components/public-shell/Brand.vue";
import {primaryDestinations,learningLinks,footerGroups} from "~/components/public-shell/navigation";
import {reviewScope} from "../shared/reference-presentation";
const config=useRuntimeConfig().public,route=useRoute(),scope=computed(()=>reviewScope(config.reviewProfile));
const classroom=computed(()=>/^\/learn\/[^/]+\/[^/]+\/lessons\//.test(route.path));
const year=useState("copyright-year",()=>new Date().getFullYear());
const mainId=useId();
const {data:accountState}=await useFetch<{available:boolean;authenticated:boolean;reference:boolean}>("/api/v1/content-account",{key:"content-account"});
const account=computed(()=>accountState.value?.available?accountState.value.authenticated?{label:"Sign out",to:"/auth/logout"}:{label:"Sign in",to:"/auth/login?"+new URLSearchParams({returnTo:route.fullPath}).toString()}:undefined);
useHead({htmlAttrs:{lang:"en"},title:"Skillor — Practical education",meta:[{name:"robots",content:"noindex, nofollow"}]});
</script>
<template>
  <NuxtRouteAnnouncer/>
  <div v-if="classroom" class="classroom-shell">
    <SkipLink :target="mainId"/>
    <header class="classroom-top"><div class="classroom-width classroom-top-inner"><Brand/><span class="classroom-label">Classroom</span><NuxtLink to="/learn" class="text-action">All courses</NuxtLink><NuxtLink v-if="account" :to="account.to" external class="button button-secondary">{{account.label}}</NuxtLink></div></header>
    <main :id="mainId" tabindex="-1"><NuxtPage/></main>
    <div v-if="accountState?.reference" class="classroom-width preview-disclaimer">Private preview · Development Reference Content</div>
  </div>
  <PublicLayout v-else :destinations="primaryDestinations" :footer-groups="footerGroups" :year="year" :learn-links="learningLinks" search-action="/search" :account="account">
    <NuxtPage/>
  </PublicLayout>
  <div v-if="accountState?.reference" class="review-status" role="note" :data-review-profile="config.reviewProfile" :data-review-revision="config.reviewRevision" :data-review-source="config.reviewSource"><div class="shell-width"><span>Private preview · Development Reference Content</span><span v-if="config.reviewProfile!=='combined'">{{scope.title}}</span></div></div>
</template>
