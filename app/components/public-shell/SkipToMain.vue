<script setup lang="ts">
const props = defineProps<{ target: string }>();
function activate(event: MouseEvent) {
  const main = document.getElementById(props.target);
  if (!main) return;
  event.preventDefault();
  main.focus({ preventScroll: true });
  main.scrollIntoView({ block: "start" });
}
</script>
<template>
  <div class="skip-navigation">
    <a class="skip-link" :href="'#' + target" @click="activate">Skip to main content</a>
  </div>
</template>
