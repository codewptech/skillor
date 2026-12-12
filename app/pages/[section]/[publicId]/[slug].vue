<script setup lang="ts">
import {domains,publicIdPattern,slugPattern} from '~~/shared/content/domains'
const route=useRoute()
if(!domains.some(d=>d.key===route.params.section)||!publicIdPattern.test(String(route.params.publicId))||!slugPattern.test(String(route.params.slug)))throw createError({statusCode:404,statusMessage:'Content not found'})
// Do not return synthetic records or disclose unpublished content before a repository adapter exists.
throw createError({statusCode:503,statusMessage:'Published content service unavailable'})
</script>
<template><div/></template>
