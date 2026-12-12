<script setup lang="ts">
import { primaryNavigation } from '~~/shared/content/domains'
const year = new Date().getFullYear()
const groups = [
 {title:'Explore',links:primaryNavigation.map(d=>({label:d.label,to:'/'+d.key}))},
 {title:'Learning support',links:[{label:'Resources',to:'/resources'},{label:'Guidance',to:'/guidance'},{label:'Contact',to:'/contact'}]},
 {title:'About Skillor',links:[{label:'Our purpose',to:'/about'},{label:'Privacy policy',to:'/privacy'},{label:'Terms of use',to:'/terms'}]}
]
</script>
<template><footer class="site-footer">
  <div class="footer-brand"><div class="sk-container footer-brand-row"><BrandLogo/><p>Practical learning, business understanding and professional development.</p></div></div>
  <div class="footer-navigation"><div class="sk-container"><nav class="footer-grid" aria-label="Footer navigation"><section v-for="group in groups" :key="group.title"><h2>{{group.title}}</h2><NuxtLink v-for="link in group.links" :key="link.to" :to="link.to">{{link.label}}</NuxtLink></section></nav><div class="footer-end">© {{year}} Skillor</div></div></div>
</footer></template>
<!-- Real social URLs have not been supplied; D004 explicitly requires hiding unavailable links. -->
