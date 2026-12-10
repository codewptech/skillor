<script setup lang="ts">
import SkipToMain from "./SkipToMain.vue";
import Header from "./Header.vue";import Footer from "./Footer.vue";
import type {FooterGroup,PrimaryDestinations,ShellLink,SocialPlatform} from "./navigation";
defineProps<{destinations:PrimaryDestinations;footerGroups:readonly FooterGroup[];year:number;symbolSrc?:string;learnLinks?:readonly ShellLink[];searchAction?:string;account?:ShellLink;social?:Partial<Record<SocialPlatform,string>>}>();
const mainId=useId();
</script>
<template><div class="site-shell"><SkipToMain :target="mainId"/><Header :destinations="destinations" :symbol-src="symbolSrc" :learn-links="learnLinks" :search-action="searchAction" :account="account"/><main :id="mainId" class="site-main" tabindex="-1"><slot/></main><Footer :groups="footerGroups" :year="year" :symbol-src="symbolSrc" :social="social"/></div></template>
