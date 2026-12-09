<script setup lang="ts">
useHead({ htmlAttrs: { lang: "en" }, title: "Skillor" });
</script>

<template>
  <div class="starter">
    <NuxtRouteAnnouncer />
    <a class="starter__skip" href="#main-content">Skip to main content</a>

    <header class="starter__content">
      <span class="starter__brand">Skillor</span>
    </header>

    <main id="main-content" class="starter__content" tabindex="-1">
      <h1>Practical business learning</h1>
      <p>Explore business concepts, career paths, and professional skills.</p>
    </main>
  </div>
</template>

<style scoped>
.starter {
  min-block-size: 100vh;
  padding: var(--sk-layout-gutter-mobile, 1rem);
  background: var(--sk-canvas, Canvas);
  color: var(--sk-text, CanvasText);
  font-family: inherit;
  line-height: 1.65;
}

.starter__content {
  max-inline-size: var(--sk-container-focused, 100%);
  margin-inline: auto;
}

.starter__brand,
h1 {
  color: var(--sk-heading, CanvasText);
}

main {
  margin-block-start: var(--sk-space-8, 2rem);
}

.starter__skip {
  position: absolute;
  inset-block-start: var(--sk-space-2, 0.5rem);
  inset-inline-start: var(--sk-space-2, 0.5rem);
  max-inline-size: calc(100% - 2rem);
  padding: var(--sk-space-2, 0.5rem);
  background: var(--sk-canvas, Canvas);
  color: var(--sk-action, LinkText);
}

.starter__skip:not(:focus) {
  clip-path: inset(50%);
}

.starter__skip:focus-visible,
main:focus-visible {
  outline: 2px solid var(--sk-focus, CanvasText);
  outline-offset: 2px;
}
</style>
