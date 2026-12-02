<script setup lang="ts">
defineProps<{
  action: string;
  label: string;
  query?: string;
  filters?: readonly {
    name: string;
    label: string;
    value?: string;
    options: readonly { value: string; label: string }[];
  }[];
}>();
</script>

<template>
  <form role="search" :aria-label="label" :action="action" method="get">
    <label>{{ label }} <input name="q" type="search" :value="query"></label>
    <label v-for="filter in filters" :key="filter.name">
      {{ filter.label }}
      <select :name="filter.name" :value="filter.value || ''">
        <option value="">All</option>
        <option v-for="option in filter.options" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </label>
    <button type="submit">Search</button>
  </form>
</template>

<style scoped>
form { display: flex; flex-wrap: wrap; align-items: end; gap: var(--sk-space-3, .75rem); }
label { display: grid; min-inline-size: 0; inline-size: min(100%, 16rem); gap: var(--sk-space-1, .25rem); }
input, select, button { font: inherit; min-block-size: var(--sk-control-min-standard, 2.75rem); max-inline-size: 100%; }
input, select { inline-size: 100%; min-inline-size: 0; box-sizing: border-box; border: 1px solid var(--sk-control-boundary, CanvasText); }
:focus-visible { outline: 2px solid var(--sk-focus, CanvasText); outline-offset: 2px; }
</style>
