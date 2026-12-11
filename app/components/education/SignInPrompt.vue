<script setup lang="ts">
import ExperienceIcon from "./ExperienceIcon.vue";
const props=defineProps<{returnTo:string;available?:boolean}>();
const login=computed(()=>"/auth/login?"+new URLSearchParams({returnTo:props.returnTo}).toString());
</script>
<template><div class="access-panel"><ExperienceIcon name="lock" :size="32" weight="duotone"/><h2>Please sign in to continue</h2><p v-if="available">A free student account is required to access this educational content.</p><p v-else>Protected lesson content requires a student account. Live sign-in is not connected to this isolated reference preview, and no protected lesson body is delivered.</p><a v-if="available" class="button button-primary" :href="login">Sign in or create an account<ExperienceIcon name="arrow"/></a><NuxtLink v-else to="/learn" class="button button-secondary">Return to learning</NuxtLink></div></template>
