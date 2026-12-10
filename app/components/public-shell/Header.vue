<script setup lang="ts">
import Brand from "./Brand.vue";import ExperienceIcon from "../education/ExperienceIcon.vue";
import {primaryLabels,type PrimaryDestinations,type ShellLink} from "./navigation";
defineProps<{symbolSrc?:string;destinations:PrimaryDestinations;learnLinks?:readonly ShellLink[];searchAction?:string;account?:ShellLink}>();
const route=useRoute(),menuOpen=ref(false),learnOpen=ref(false),searchOpen=ref(false);
const menuButton=ref<HTMLButtonElement>(),searchButton=ref<HTMLButtonElement>(),searchInput=ref<HTMLInputElement>();let learnButton:HTMLButtonElement|undefined;
function setLearnButton(el:unknown){learnButton=el instanceof HTMLButtonElement?el:undefined;}
const headerRoot=ref<HTMLElement>();
function outside(e:PointerEvent){if(e.target instanceof Node&&!headerRoot.value?.contains(e.target))close()}
onMounted(()=>document.addEventListener("pointerdown",outside));
onBeforeUnmount(()=>document.removeEventListener("pointerdown",outside));
const menuId=useId(),learnId=useId(),searchId=useId(),desktopSearchId=useId();
const query=computed(()=>route.path==="/search"&&typeof route.query.q==="string"?route.query.q:"");
function current(to:string,desc=false){return route.path===to||(desc&&to!=="/"&&route.path.startsWith(to+"/"));}
function close(){menuOpen.value=false;learnOpen.value=false;searchOpen.value=false;}
async function toggleSearch(){const next=!searchOpen.value;close();searchOpen.value=next;if(next){await nextTick();searchInput.value?.focus()}}
function toggleMenu(){const next=!menuOpen.value;close();menuOpen.value=next;}
function escape(e:KeyboardEvent){if(learnOpen.value){e.preventDefault();learnOpen.value=false;learnButton?.focus()}else if(searchOpen.value){e.preventDefault();close();searchButton.value?.focus()}else if(menuOpen.value){e.preventDefault();close();menuButton.value?.focus()}}
watch(()=>route.fullPath.split("#",1)[0],close);
</script>
<template>
<header ref="headerRoot" class="site-header" @keydown.esc="escape"><div class="shell-width header-row">
  <Brand :symbol-src="symbolSrc"/>
  <div class="mobile-actions">
    <button v-if="searchAction" ref="searchButton" type="button" class="icon-button" aria-label="Search Skillor" :aria-controls="searchId" :aria-expanded="searchOpen" @click="toggleSearch"><ExperienceIcon name="search" :size="22"/></button>
    <button ref="menuButton" class="menu-toggle icon-button" type="button" :aria-expanded="menuOpen" :aria-controls="menuId" @click="toggleMenu"><ExperienceIcon :name="menuOpen?'close':'menu'" :size="24"/><span class="visually-hidden">Menu</span></button>
  </div>
  <div :id="menuId" class="header-menu" :class="{'is-open':menuOpen}">
    <nav class="primary-nav" aria-label="Primary"><ul><li v-for="label in primaryLabels" :key="label" v-show="destinations[label]||(label==='Learn'&&learnLinks?.length)"><div class="nav-pair">
      <button v-if="label==='Learn'&&learnLinks?.length" :ref="setLearnButton" class="learn-toggle" :class="{'nav-active':current('/learn',true)||current('/resources',true)}" type="button" :aria-controls="learnId" :aria-expanded="learnOpen" @click="learnOpen=!learnOpen"><span>{{label}}</span><ExperienceIcon name="down" :size="16"/></button>
      <NuxtLink v-else-if="destinations[label]" :to="destinations[label]!" :class="{'nav-active':current(destinations[label]!,true)}" :aria-current="current(destinations[label]!)?'page':undefined" @click="close">{{label}}</NuxtLink></div>
      <ul v-if="label==='Learn'&&learnLinks?.length" v-show="learnOpen" :id="learnId" class="nav-dropdown"><li v-for="link in learnLinks" :key="link.to"><NuxtLink :to="link.to" :aria-current="current(link.to)?'page':undefined" @click="close">{{link.label}}<ExperienceIcon name="chevron" :size="18"/></NuxtLink></li></ul></li></ul></nav>
    <nav class="mobile-support" aria-label="Supporting pages"><NuxtLink to="/about" @click="close">About Skillor</NuxtLink><NuxtLink to="/guidance" @click="close">Guidance</NuxtLink><NuxtLink to="/contact" @click="close">Contact</NuxtLink></nav>
    <NuxtLink v-if="account" class="button button-secondary" :to="account.to" external>{{account.label}}</NuxtLink>
  </div>
  <form v-if="searchAction" class="header-search desktop-search" role="search" aria-label="Global search" :action="searchAction" method="get"><label class="visually-hidden" :for="desktopSearchId">Search Skillor</label><input :id="desktopSearchId" name="q" type="search" placeholder="Search Skillor" :value="query" maxlength="200" required><button class="icon-button" type="submit" aria-label="Search"><ExperienceIcon name="search" :size="20"/></button></form>
  <div v-if="searchAction" v-show="searchOpen" :id="searchId" class="mobile-search-panel"><form class="header-search" role="search" aria-label="Global search" :action="searchAction" method="get"><label class="visually-hidden" :for="searchId+'-input'">Search Skillor</label><input :id="searchId+'-input'" ref="searchInput" name="q" type="search" placeholder="Search Skillor" :value="query" maxlength="200" required><button class="icon-button" type="submit" aria-label="Search"><ExperienceIcon name="search" :size="20"/></button></form></div>
</div></header>
</template>
