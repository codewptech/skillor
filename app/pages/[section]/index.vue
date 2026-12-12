<script setup lang="ts">
import {domains,type Domain} from '~~/shared/content/domains'
const route=useRoute()
const key=computed(()=>String(route.params.section))
const domain=computed(()=>domains.find(d=>d.key===key.value))
const supporting:Record<string,{title:string;description:string}>={about:{title:'About Skillor',description:'Skillor is an independent educational platform focused on practical learning, business understanding and professional development.'},guidance:{title:'Guidance',description:'Explore your educational and professional direction. Detailed guidance services are not yet available.'},contact:{title:'Contact',description:'Official contact details have not yet been configured.'},privacy:{title:'Privacy policy',description:'The final privacy policy has not yet been published.'},terms:{title:'Terms of use',description:'The final terms of use have not yet been published.'}}
const support=computed(()=>supporting[key.value])
if(!domain.value&&!support.value)throw createError({statusCode:404,statusMessage:'Page not found'})
useSeoMeta({title:()=>domain.value?.title||support.value?.title||'Skillor'})
</script>
<template><ContentDirectory v-if="domain" :key="domain.key" :domain="domain.key as Domain"/><div v-else-if="support" class="sk-container directory-page"><AppBreadcrumb :items="[{label:'Home',to:'/'},{label:support.title}]"/><h1>{{support.title}}</h1><p class="sk-reading">{{support.description}}</p></div></template>
