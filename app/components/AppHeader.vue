<script setup lang="ts">
import { primaryNavigation } from '~~/shared/content/domains'
const route = useRoute()
const config = useRuntimeConfig()
const menuOpen = ref(false)
const searchOpen = ref(false)
const query = ref('')
const menuButton = ref<HTMLButtonElement>()
const searchButton = ref<HTMLButtonElement>()
const searchInput = ref<HTMLInputElement>()
const menuPanel = ref<HTMLElement>()
function closeMenu(restore=false) { menuOpen.value=false; if(restore) nextTick(()=>menuButton.value?.focus()) }
function closeSearch(restore=false) { searchOpen.value=false; if(restore) nextTick(()=>searchButton.value?.focus()) }
function toggleMenu() { if(menuOpen.value) return closeMenu(true); closeSearch(); menuOpen.value=true; nextTick(()=>menuPanel.value?.querySelector<HTMLElement>('a')?.focus()) }
function toggleSearch() { if(searchOpen.value) return closeSearch(true); closeMenu(); searchOpen.value=true; nextTick(()=>searchInput.value?.focus()) }
function submitSearch() { const q=query.value.trim().slice(0,200); if(!q)return; closeSearch(); navigateTo({path:'/search',query:{q}}) }
watch(()=>route.fullPath,()=>{closeMenu();closeSearch()})
function escape() { if(searchOpen.value)closeSearch(true);else if(menuOpen.value)closeMenu(true) }
</script>
<template>
<header class="site-header" @keydown.esc="escape">
  <div class="sk-container header-row">
    <BrandLogo />
    <nav class="desktop-navigation" aria-label="Main navigation">
      <div class="learn-navigation"><NuxtLink to="/learn" :class="{active:route.path.startsWith('/learn')}" >Learn</NuxtLink><details><summary aria-label="More learning destinations"><AppIcon name="caret-down" /></summary><div class="learn-menu"><NuxtLink to="/learn">Course catalogue</NuxtLink><NuxtLink to="/resources">Resources</NuxtLink></div></details></div>
      <NuxtLink v-for="d in primaryNavigation.slice(1)" :key="d.key" :to="'/'+d.key" :class="{active:route.path==='/' + d.key||route.path.startsWith('/'+d.key+'/')}">{{d.label}}</NuxtLink>
    </nav>
    <div class="header-actions">
      <button ref="searchButton" class="icon-control search-toggle" type="button" aria-label="Search Skillor" :aria-expanded="searchOpen" aria-controls="header-search" @click="toggleSearch"><AppIcon name="magnifying-glass-bold"/><span class="search-label">Search</span></button>
      <a v-if="!config.public.reviewPublicOnly" href="/auth/login" class="button button-outline sign-in">Sign in</a>
      <button ref="menuButton" class="icon-control mobile-menu-button" type="button" :aria-expanded="menuOpen" aria-controls="mobile-menu" :aria-label="menuOpen?'Close menu':'Open menu'" @click="toggleMenu"><AppIcon :name="menuOpen?'x-bold':'list-bold'"/></button>
    </div>
  </div>
  <div v-if="searchOpen" id="header-search" class="header-panel">
    <form class="sk-container search-form" role="search" @submit.prevent="submitSearch"><label for="global-search" class="sr-only">Search all Skillor content</label><input id="global-search" ref="searchInput" v-model="query" type="search" maxlength="200" placeholder="Search courses, articles and more" required><button class="button" type="submit">Search</button></form>
  </div>
  <nav v-if="menuOpen" id="mobile-menu" ref="menuPanel" class="header-panel mobile-navigation" aria-label="Mobile navigation">
    <div class="sk-container"><NuxtLink v-for="d in primaryNavigation" :key="d.key" :to="'/'+d.key">{{d.label}}</NuxtLink><NuxtLink to="/resources">Resources</NuxtLink><NuxtLink to="/guidance">Guidance</NuxtLink><NuxtLink to="/about">About Skillor</NuxtLink><NuxtLink to="/contact">Contact</NuxtLink><a v-if="!config.public.reviewPublicOnly" href="/auth/login">Sign in</a></div>
  </nav>
</header>
</template>
