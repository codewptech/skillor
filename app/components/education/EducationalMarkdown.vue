<script setup lang="ts">
import {EducationalMarkdownRenderer} from "../../../shared/educational-markdown.mjs";
import "katex/dist/katex.min.css";
defineProps<{value:string}>();
</script>
<template><EducationalMarkdownRenderer :value="value"/></template>
