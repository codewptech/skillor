<script setup lang="ts">
import Directory from "~/components/education/Directory.vue";
import { allItems, labels, type Section } from "~/utils/review-content";

const featured = allItems.filter(item => item.to.endsWith("/sample-1"));
const destinations: Section[] = ["learn", "articles", "careers", "projects", "webinars", "resources"];
</script>

<template>
  <section class="intro" aria-labelledby="home-title">
    <div>
      <h1 id="home-title">Practical business learning</h1>
      <p>Explore business concepts, career paths, and professional skills.</p>
      <NuxtLink class="start" to="/learn">Explore learning <span aria-hidden="true">→</span></NuxtLink>
    </div>
    <nav class="browse" aria-label="Explore Skillor">
      <h2>Browse by interest</h2>
      <ul>
        <li v-for="destination in destinations" :key="destination">
          <NuxtLink :to="'/' + destination">{{ labels[destination] }} <span aria-hidden="true">→</span></NuxtLink>
        </li>
      </ul>
    </nav>
  </section>
  <Directory class="featured" title="Explore sample content" state="success" :items="featured" />
</template>

<style scoped>
.featured { --sk-card-min-width: 19rem; }
.intro {
  display: grid;
  gap: clamp(1rem, 5vw, 4rem);
  align-items: center;
  padding: clamp(1.25rem, 5vw, 4.5rem);
  margin-block-end: var(--sk-space-12, 3rem);
  background: var(--sk-surface-warm, Canvas);
  border: 1px solid var(--sk-border, CanvasText);
  border-radius: var(--sk-radius-xl, 1rem);
}
.intro h1 { margin: 0; max-inline-size: 16ch; font-size: clamp(2rem, 1.2rem + 3vw, 3.5rem); letter-spacing: -.025em; }
.intro p { max-inline-size: 42ch; color: var(--sk-text-muted, CanvasText); }
.start {
  display: inline-flex;
  gap: .6em;
  min-block-size: var(--sk-control-min-standard, 2.75rem);
  align-items: center;
  padding: .35em .85em;
  border-radius: var(--sk-radius-md, .5rem);
  background: var(--sk-action, Highlight);
  color: var(--sk-action-text, HighlightText);
  font-weight: 650;
  text-decoration: none;
}
.start:hover { background: var(--sk-action-hover, Highlight); text-decoration: underline; }
.browse {
  min-inline-size: 0;
  padding: clamp(.75rem, 2vw, 1.5rem);
  background: var(--sk-canvas, Canvas);
  border: 1px solid var(--sk-border, CanvasText);
  border-radius: var(--sk-radius-lg, .75rem);
}
.browse h2 { font-size: 1.125rem; margin-block: 0 .5em; }
.browse ul { list-style: none; margin: 0; padding: 0; }
.browse li + li { border-block-start: 1px solid var(--sk-border, CanvasText); }
.browse a { display: flex; gap: .5em; justify-content: space-between; padding: .45em .25em; color: var(--sk-action, LinkText); text-underline-offset: .18em; }
.browse a:hover { background: var(--sk-surface-selected, Canvas); }
a:focus-visible { outline: 2px solid var(--sk-focus, CanvasText); outline-offset: 2px; }
.start:focus-visible { box-shadow: 0 0 0 2px var(--sk-focus-on-action, Canvas); }
@media (min-width: 48rem) { .intro { grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); } }
</style>
