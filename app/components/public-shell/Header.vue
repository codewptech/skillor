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
    <Brand :symbol-src="symbolSrc" />
    <button ref="menuButton" class="menu-toggle" type="button" :aria-expanded="menuOpen"
      :aria-controls="menuId" @click="menuOpen ? closeMenu() : menuOpen = true">
      Menu
    </button>
    <div :id="menuId" class="menu" :class="{ 'menu--open': menuOpen }">
      <nav aria-label="Primary">
        <ul>
          <li v-for="label in primaryLabels" :key="label">
            <NuxtLink v-if="destinations[label]" :to="destinations[label]!"
              :class="{ active: current(destinations[label]!, true) }"
              :aria-current="current(destinations[label]!) ? 'page' : 'false'" @click="closeMenu">{{ label }}</NuxtLink>
            <template v-if="label === 'Learn' && learnLinks?.length">
              <button :ref="setLearnButton" type="button" :aria-expanded="learnOpen" :aria-controls="learnId"
                @click="learnOpen = !learnOpen">More learning links</button>
              <ul v-show="learnOpen" :id="learnId" class="submenu">
                <li v-for="link in learnLinks" :key="link.to">
                  <NuxtLink :to="link.to" @click="closeMenu">{{ link.label }}</NuxtLink>
                </li>
              </ul>
            </template>
          </li>
        </ul>
      </nav>
      <form v-if="searchAction" role="search" aria-label="Global search" :action="searchAction" method="get">
        <label :for="menuId + '-search'">Search Skillor</label>
        <input :id="menuId + '-search'" name="q" type="search" required>
        <button type="submit">Search</button>
      </form>
      <NuxtLink v-if="account" :to="account.to" external>{{ account.label }}</NuxtLink>
    </div>
  </header>
</template>

<style scoped>
.header, .menu, nav > ul, form { display: flex; align-items: center; gap: var(--sk-space-3, .75rem); }
.header { justify-content: space-between; flex-wrap: wrap; padding: var(--sk-space-4, 1rem); background: var(--sk-canvas, Canvas); }
.menu { flex-wrap: wrap; min-inline-size: 0; max-inline-size: 100%; }
ul { list-style: none; padding: 0; margin: 0; }
li { position: relative; }
a { color: var(--sk-action, LinkText); }
.active { font-weight: 700; text-decoration-thickness: .15em; }
.submenu { background: var(--sk-canvas, Canvas); padding: var(--sk-space-3, .75rem); }
button, input { font: inherit; min-block-size: var(--sk-control-min-standard, 2.75rem); }
input { min-inline-size: 0; inline-size: min(100%, 12rem); max-inline-size: 100%; border: 1px solid var(--sk-control-boundary, CanvasText); }
form { flex-wrap: wrap; min-inline-size: 0; max-inline-size: 100%; }
:focus-visible { outline: 2px solid var(--sk-focus, CanvasText); outline-offset: 2px; }
.menu-toggle, .menu { display: none; }
.menu-toggle { display: inline-block; }
.menu--open { display: flex; flex-basis: 100%; align-items: flex-start; flex-direction: column; }
nav > ul { align-items: flex-start; flex-direction: column; }
@media (min-width: 80rem) {
  .menu-toggle { display: none; }
  .menu, .menu--open { display: flex; flex-basis: auto; flex-direction: row; align-items: center; }
  nav > ul { flex-direction: row; align-items: center; }
  .submenu { position: absolute; z-index: 1; inset-block-start: 100%; min-inline-size: max-content; }
}
</style>
