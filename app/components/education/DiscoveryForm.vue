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
    <label>{{ label }} <input class="control" name="q" type="search" :value="query"></label>
    <label v-for="filter in filters" :key="filter.name">
      {{ filter.label }}
      <select class="control" :name="filter.name" :value="filter.value || ''">
        <option value="">All</option>
        <option v-for="option in filter.options" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </label>
    <button class="control control--action" type="submit">Search</button>
  </form>
</template>

<style scoped src="./controls.css"></style>
<style scoped>
form {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--sk-space-3, .75rem);
  padding: var(--sk-space-4, 1rem);
  background: var(--sk-surface-cool, Canvas);
  border-radius: var(--sk-radius-lg, .75rem);
}
label { display: grid; flex: 1 1 12rem; min-inline-size: 0; gap: .3em; font-weight: 600; }
input, select { inline-size: 100%; min-inline-size: 0; font-weight: 400; }
</style>
