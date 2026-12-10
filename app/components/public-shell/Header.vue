<script setup lang="ts">
import Brand from "./Brand.vue";
import { primaryLabels, type PrimaryDestinations, type ShellLink } from "./navigation";

defineProps<{
  symbolSrc?: string;
  destinations: PrimaryDestinations;
  learnLinks?: readonly ShellLink[];
  searchAction?: string;
  account?: ShellLink;
}>();

const route = useRoute();
const router = useRouter();
const menuOpen = ref(false);
const learnOpen = ref(false);
const menuButton = ref<HTMLButtonElement>();
let learnButton: HTMLButtonElement | undefined;
function setLearnButton(el: unknown) {
  learnButton = el instanceof HTMLButtonElement ? el : undefined;
}

const menuId = useId();
const learnId = useId();

function current(to: string, includeDescendants = false) {
  const destination = router.resolve(to);
  const pathMatches = route.path === destination.path
    || (includeDescendants && destination.path !== "/" && route.path.startsWith(destination.path + "/"));
  return pathMatches && Object.entries(destination.query).every(
    ([key, value]) => JSON.stringify(route.query[key]) === JSON.stringify(value),
  );
}

function closeMenu() {
  menuOpen.value = false;
  learnOpen.value = false;
}

function escapeMenu(event: KeyboardEvent) {
  if (learnOpen.value) {
    event.preventDefault();
    learnOpen.value = false;
    learnButton?.focus();
  } else if (menuOpen.value) {
    event.preventDefault();
    closeMenu();
    menuButton.value?.focus();
  }
}

watch(() => route.fullPath.split("#", 1)[0], closeMenu);
</script>

<template>
  <header class="header" @keydown.esc="escapeMenu">
    <div class="header-inner">
    <Brand :symbol-src="symbolSrc" />
    <button ref="menuButton" class="menu-toggle" type="button" :aria-expanded="menuOpen"
      :aria-controls="menuId" @click="menuOpen ? closeMenu() : menuOpen = true">
      Menu
    </button>
    <div :id="menuId" class="menu" :class="{ 'menu--open': menuOpen }">
      <nav aria-label="Primary">
        <ul>
          <li v-for="label in primaryLabels" :key="label" v-show="destinations[label] || (label === 'Learn' && learnLinks?.length)">
            <div class="nav-item">
            <NuxtLink v-if="destinations[label]" :to="destinations[label]!"
              :class="{ active: current(destinations[label]!, true) }"
              :aria-current="current(destinations[label]!) ? 'page' : 'false'" @click="closeMenu">{{ label }}</NuxtLink>

              <button v-if="label === 'Learn' && learnLinks?.length" :ref="setLearnButton" class="learn-toggle" aria-label="More learning links" type="button" :aria-expanded="learnOpen" :aria-controls="learnId"
                @click="learnOpen = !learnOpen"><span class="chevron" aria-hidden="true" /></button>
            </div>
              <ul v-if="label === 'Learn' && learnLinks?.length" v-show="learnOpen" :id="learnId" class="submenu">
                <li v-for="link in learnLinks" :key="link.to">
                  <NuxtLink :to="link.to" @click="closeMenu">{{ link.label }}</NuxtLink>
                </li>
              </ul>
          </li>
        </ul>
      </nav>
      <form v-if="searchAction" role="search" aria-label="Global search" :action="searchAction" method="get">
        <label class="search-label" :for="menuId + '-search'">Search Skillor</label>
        <input :id="menuId + '-search'" name="q" type="search" placeholder="Search Skillor" required>
        <button class="search-submit" type="submit">Search</button>
      </form>
      <NuxtLink v-if="account" class="account" :to="account.to" external>{{ account.label }}</NuxtLink>
    </div>
    </div>
  </header>
</template>

<style scoped>
.header {
  background: var(--sk-canvas, Canvas);
  border-block-end: 1px solid var(--sk-border, CanvasText);
}
.header-inner {
  box-sizing: border-box;
  max-inline-size: var(--sk-container-standard, 82.5rem);
  min-block-size: var(--sk-layout-header-mobile, 4rem);
  padding: .5rem var(--sk-layout-gutter-mobile, 1rem);
  margin-inline: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--sk-space-3, .75rem);
}
.menu {
  display: none;
  flex-basis: 100%;
  min-inline-size: 0;
  padding-block: var(--sk-space-2, .5rem);
}
.menu--open { display: grid; gap: var(--sk-space-4, 1rem); }
ul { list-style: none; padding: 0; margin: 0; }
nav > ul { display: flex; flex-direction: column; gap: .25rem; }
li { position: relative; min-inline-size: 0; }
.nav-item { display: flex; align-items: center; }
.nav-item a, .submenu a, .account {
  display: inline-flex;
  align-items: center;
  min-block-size: var(--sk-control-min-standard, 2.75rem);
  padding-inline: .65rem;
  border-radius: var(--sk-radius-md, .5rem);
  color: var(--sk-heading, CanvasText);
  font-weight: 600;
  text-decoration: none;
}
.nav-item a:hover, .submenu a:hover, .account:hover { background: var(--sk-surface-cool, Canvas); text-decoration: underline; }
.nav-item .active { background: var(--sk-surface-selected, Canvas); color: var(--sk-action, LinkText); text-decoration: underline; text-underline-offset: .3em; }
button, input { box-sizing: border-box; font: inherit; min-block-size: var(--sk-control-min-standard, 2.75rem); }
button {
  border: 1px solid var(--sk-control-boundary, CanvasText);
  border-radius: var(--sk-radius-md, .5rem);
  padding: .35rem .75rem;
  background: var(--sk-canvas, Canvas);
  color: var(--sk-heading, CanvasText);
  font-weight: 600;
  cursor: pointer;
}
button:hover { background: var(--sk-surface-cool, Canvas); }
.learn-toggle { display: inline-grid; place-items: center; inline-size: 2.75rem; flex: 0 0 auto; border-color: transparent; }
.chevron { inline-size: .45em; block-size: .45em; border: solid currentColor; border-width: 0 2px 2px 0; transform: rotate(45deg); }
.learn-toggle[aria-expanded="true"] .chevron { transform: rotate(225deg); }
.submenu { background: var(--sk-canvas, Canvas); padding: .5rem; border-inline-start: 2px solid var(--sk-action, LinkText); }
form { position: relative; display: flex; align-items: center; flex-wrap: wrap; gap: .5rem; min-inline-size: 0; }
.search-label { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
input {
  flex: 1 1 9rem;
  min-inline-size: 0;
  inline-size: min(100%, 12rem);
  max-inline-size: 100%;
  padding-inline: .75rem;
  background: var(--sk-canvas, Canvas);
  color: var(--sk-text, CanvasText);
  border: 1px solid var(--sk-control-boundary, CanvasText);
  border-radius: var(--sk-radius-md, .5rem);
}
input::placeholder { color: var(--sk-text-muted, GrayText); opacity: 1; }
.search-submit { color: var(--sk-action-text, HighlightText); background: var(--sk-action, Highlight); border-color: transparent; }
.search-submit:hover { background: var(--sk-action-hover, Highlight); }
:focus-visible { outline: 2px solid var(--sk-focus, CanvasText); outline-offset: 2px; }
.search-submit:focus-visible { box-shadow: 0 0 0 2px var(--sk-focus-on-action, Canvas); }
@media (min-width: 80rem) {
  .header-inner { min-block-size: var(--sk-layout-header-desktop, 4.5rem); padding-inline: var(--sk-layout-gutter-desktop, 2rem); }
  .menu-toggle { display: none; }
  .menu, .menu--open { display: flex; flex: 1 1 auto; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: .75rem; padding: 0; }
  nav > ul { flex-direction: row; flex-wrap: wrap; align-items: center; }
  .submenu {
    position: absolute;
    z-index: 2;
    inset-block-start: calc(100% + .25rem);
    min-inline-size: min(14rem, 36vw);
    border: 1px solid var(--sk-border, CanvasText);
    border-radius: var(--sk-radius-md, .5rem);
    box-shadow: 0 .5rem 1.5rem color-mix(in srgb, var(--sk-heading, CanvasText) 14%, transparent);
  }
}
</style>
