<script setup lang="ts">
import type {ReferenceLesson} from "../../../shared/reference-view";
import EducationalMedia from "./EducationalMedia.vue";
import LearningActions from "./LearningActions.vue";import PracticePanel from "./PracticePanel.vue";
import EducationalMarkdown from "./EducationalMarkdown.vue";import SignInPrompt from "./SignInPrompt.vue";
import Curriculum from "./Curriculum.vue";import ExperienceIcon from "./ExperienceIcon.vue";import ReferenceBlocks from "./ReferenceBlocks.vue";
const props=defineProps<{view:ReferenceLesson}>();
const curriculumOpen=ref(false),desktopCollapsed=ref(false),notesOpen=ref(false),toggle=ref<HTMLButtonElement>(),desktopToggle=ref<HTMLButtonElement>();
const curriculumId=useId();
watch(()=>props.view.canonical,()=>{curriculumOpen.value=false;notesOpen.value=false});
function close(){if(window.matchMedia("(min-width:1024px)").matches){desktopCollapsed.value=true;desktopToggle.value?.focus()}else{curriculumOpen.value=false;toggle.value?.focus()}}
</script>
<template><div class="classroom-width classroom-page" data-system="courses">
  <div class="classroom-context"><NuxtLink class="text-action" :to="view.coursePath"><ExperienceIcon name="back" :size="20"/>Back to course</NuxtLink><span>{{view.courseTitle}}</span><button ref="toggle" type="button" class="button button-neutral mobile-only" :aria-expanded="curriculumOpen" :aria-controls="curriculumId" @click="curriculumOpen=!curriculumOpen"><ExperienceIcon name="menu"/>Curriculum</button><button ref="desktopToggle" type="button" class="button button-neutral desktop-only" :aria-expanded="!desktopCollapsed" :aria-controls="curriculumId" @click="desktopCollapsed=!desktopCollapsed"><ExperienceIcon name="menu"/>Curriculum</button></div>
  <div class="classroom-grid" :class="{'is-collapsed':desktopCollapsed}"><aside :id="curriculumId" class="classroom-sidebar" :class="{'curriculum-expanded':curriculumOpen}" @keydown.esc="close"><div class="classroom-side-head"><h2>Curriculum</h2><button type="button" class="icon-button mobile-only" aria-label="Close curriculum" @click="close"><ExperienceIcon name="close"/></button></div><Curriculum :modules="view.modules" :selected="view.canonical"/></aside>
  <div class="lesson-main"><nav class="breadcrumbs" aria-label="Breadcrumb"><ol><li><NuxtLink to="/learn">Learn</NuxtLink><ExperienceIcon name="chevron" :size="14"/></li><li><NuxtLink :to="view.coursePath">{{view.courseTitle}}</NuxtLink><ExperienceIcon name="chevron" :size="14"/></li><li aria-current="page">{{view.title}}</li></ol></nav><p class="eyebrow">{{view.moduleTitle}}</p><h1>{{view.title}}</h1><p class="page-lead">{{view.summary}}</p>
    <SignInPrompt v-if="view.requiresSignIn" :return-to="view.canonical" :available="view.signInAvailable"/>
    <template v-else><EducationalMedia :key="view.canonical" :attachments="view.attachments"/><div v-if="view.notes?.length||view.notesMarkdown" class="lesson-panels" aria-label="Lesson content"><button type="button" :aria-pressed="!notesOpen" @click="notesOpen=false">Overview</button><button type="button" :aria-pressed="notesOpen" @click="notesOpen=true">Notes</button></div>
    <article class="lesson-prose"><template v-if="notesOpen&&view.notesMarkdown"><h2>Notes</h2><EducationalMarkdown :value="view.notesMarkdown"/></template><template v-else-if="notesOpen&&view.notes?.length"><h2>Notes</h2><ul><li v-for="note in view.notes" :key="note">{{note}}</li></ul></template><EducationalMarkdown v-else-if="view.markdown" :value="view.markdown"/><ReferenceBlocks v-else :blocks="view.body||[]"/></article><LearningActions :canonical="view.canonical" :attachments="view.attachments" :authenticated="view.authenticated"/><PracticePanel :questions="view.practice||[]" :available="!!view.practiceAvailable" :authenticated="view.authenticated" :canonical="view.canonical"/></template>
    <nav class="lesson-adjacent" aria-label="Lesson navigation"><NuxtLink v-if="view.previous" :to="view.previous.to" class="button button-secondary"><ExperienceIcon name="back" :size="20"/>Previous lesson</NuxtLink><span v-else/><NuxtLink v-if="view.next" :to="view.next.to" class="button button-primary">Next lesson<ExperienceIcon name="arrow" :size="20"/></NuxtLink></nav>
  </div></div>
</div></template>
