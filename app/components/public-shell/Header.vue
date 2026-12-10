<script setup lang="ts">
import Brand from "./Brand.vue";
import {primaryLabels,type PrimaryDestinations,type ShellLink} from "./navigation";
defineProps<{symbolSrc?:string;destinations:PrimaryDestinations;learnLinks?:readonly ShellLink[];searchAction?:string;account?:ShellLink}>();
const route=useRoute(),menuOpen=ref(false),learnOpen=ref(false);
const menuButton=ref<HTMLButtonElement>(),learnButton=ref<HTMLButtonElement[]>();
const menuId=useId(),learnId=useId(),searchId=useId();
const query=computed(()=>route.path==="/search"&&typeof route.query.q==="string"?route.query.q:"");
function current(to:string,desc=false){return route.path===to||(desc&&to!=="/"&&route.path.startsWith(to+"/"));}
function close(){menuOpen.value=false;learnOpen.value=false;}
function escape(e:KeyboardEvent){if(learnOpen.value){e.preventDefault();learnOpen.value=false;learnButton.value?.[0]?.focus()}else if(menuOpen.value){e.preventDefault();close();menuButton.value?.focus()}}
watch(()=>route.fullPath.split("#",1)[0],close);
</script>
<template>
<header class="site-header" @keydown.esc="escape"><div class="shell-width header-row">
<Brand :symbol-src="symbolSrc"/>
<button ref="menuButton" class="menu-toggle icon-button" type="button" :aria-expanded="menuOpen" :aria-controls="menuId" @click="menuOpen?close():menuOpen=true"><span aria-hidden="true">{{menuOpen?'×':'☰'}}</span> Menu</button>
<div :id="menuId" class="header-menu" :class="{'is-open':menuOpen}">
<nav class="primary-nav" aria-label="Primary"><ul><li v-for="label in primaryLabels" :key="label" v-show="destinations[label]||(label==='Learn'&&learnLinks?.length)"><div class="nav-pair">
<NuxtLink v-if="destinations[label]" :to="destinations[label]!" :class="{'nav-active':current(destinations[label]!,true)}" :aria-current="current(destinations[label]!)?'page':undefined" @click="close">{{label}}</NuxtLink>
<button v-if="label==='Learn'&&learnLinks?.length" ref="learnButton" class="learn-toggle icon-button" type="button" aria-label="More learning links" :aria-controls="learnId" :aria-expanded="learnOpen" @click="learnOpen=!learnOpen"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div>
<ul v-if="label==='Learn'&&learnLinks?.length" v-show="learnOpen" :id="learnId" class="nav-dropdown"><li v-for="link in learnLinks" :key="link.to"><NuxtLink :to="link.to" @click="close">{{link.label}} <span aria-hidden="true">→</span></NuxtLink></li></ul></li></ul></nav>
<form v-if="searchAction" class="header-search" role="search" aria-label="Global search" :action="searchAction" method="get"><label class="visually-hidden" :for="searchId">Search Skillor</label><input :id="searchId" name="q" type="search" placeholder="Search Skillor" :value="query" maxlength="200" required><button class="icon-button" type="submit" aria-label="Search"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg></button></form>
<NuxtLink v-if="account" class="button button-primary" :to="account.to" external>{{account.label}}</NuxtLink></div></div></header>
</template>
