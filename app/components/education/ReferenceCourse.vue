<script setup lang="ts">import type {ReferenceCourse} from "../../../shared/reference-view";import EducationalMarkdown from "./EducationalMarkdown.vue";
import EducationalMedia from "./EducationalMedia.vue";import LearningActions from "./LearningActions.vue";
import ExperienceIcon from "./ExperienceIcon.vue";import Curriculum from "./Curriculum.vue";import RelatedContent from "./RelatedContent.vue";
const props=defineProps<{view:ReferenceCourse}>();
const lessons=computed(()=>props.view.modules.flatMap(m=>m.lessons));
</script>
<template>
<section class="course-overview" data-system="courses">
  <div class="course-hero"><div><p class="eyebrow"><ExperienceIcon name="courses" :size="22"/> Course overview</p><h1>{{view.title}}</h1><p class="page-lead">{{view.summary}}</p><div class="course-metrics"><span>{{view.modules.length}} modules</span><span>{{lessons.length}} lessons</span></div><NuxtLink v-if="lessons.length" :to="lessons[0]!.to" class="button button-primary">Start learning<ExperienceIcon name="arrow"/></NuxtLink></div><div class="course-cover" aria-hidden="true"><ExperienceIcon name="courses" :size="108" weight="duotone"/><span>COURSE</span></div></div>
  <div class="course-content"><section v-if="view.intro||view.introMarkdown"><h2>About this course</h2><EducationalMarkdown v-if="view.introMarkdown" :value="view.introMarkdown"/><p v-else>{{view.intro}}</p></section><section><div class="section-heading"><h2>Curriculum</h2><span>{{lessons.length}} lessons</span></div><Curriculum :modules="view.modules"/></section></div>
  <EducationalMedia :attachments="view.attachments"/><LearningActions :canonical="view.canonical" :attachments="view.attachments" :authenticated="view.authenticated"/>
  <RelatedContent :items="view.related"/>
</section>
</template>
