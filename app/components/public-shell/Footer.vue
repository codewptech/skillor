<script setup lang="ts">
import Brand from "./Brand.vue";import ExperienceIcon from "../education/ExperienceIcon.vue";import {socialOrder,type FooterGroup,type SocialPlatform} from "./navigation";
defineProps<{symbolSrc?:string;groups:readonly FooterGroup[];social?:Partial<Record<SocialPlatform,string>>;year:number}>();
</script>
<template><footer class="site-footer">
  <div class="footer-brand"><div class="shell-width footer-brand-row"><Brand :symbol-src="symbolSrc"/><p>Practical learning and professional development.</p></div></div>
  <div class="footer-lower"><div class="shell-width footer-columns">
    <nav v-for="group in groups" :key="group.label" :aria-label="group.label"><h2>{{group.label}}</h2><ul><li v-for="link in group.links" :key="link.to"><NuxtLink :to="link.to">{{link.label}}</NuxtLink></li></ul></nav>
    <div class="footer-end"><small>© {{year}} Skillor</small><ul v-if="social" class="footer-social"><template v-for="platform in socialOrder" :key="platform"><li v-if="social[platform]"><a :href="social[platform]" :aria-label="platform"><ExperienceIcon :name="platform" :size="24"/></a></li></template></ul></div>
  </div></div>
</footer></template>
