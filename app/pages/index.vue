<script setup lang="ts">
import type { ReferenceHome, ReferenceSection } from "../../shared/reference-view";
import ExperienceIcon from "~/components/education/ExperienceIcon.vue";
import LearningIllustration from "~/components/education/LearningIllustration.vue";
import ContentCard from "~/components/education/ContentCard.vue";
import { sectionNames, systems, reviewScope } from "../../shared/reference-presentation";
const config = useRuntimeConfig().public;
const scope = computed(() => reviewScope(config.reviewProfile));
const { data, error, refresh } = await useFetch<ReferenceHome>("/api/v1/reference-preview", { query: { path: "/" }, key: "reference-home" });
const descriptions: Record<ReferenceSection, string> = {
  learn: "Structured courses, modules and lessons.",
  articles: "Ideas, concepts and business insights.",
  careers: "Explore roles and professional directions.",
  projects: "Put your knowledge into practice.",
  webinars: "Educational sessions and discussions.",
  resources: "Guides, templates and learning materials."
};
const destinations = (Object.keys(sectionNames) as ReferenceSection[]).map(section => ({ section, system: systems[section] }));
const ordered: { section: ReferenceSection; title: string; lead: string; action: string }[] = [
  { section: "learn", title: "Explore courses", lead: "Build knowledge through structured learning.", action: "All courses" },
  { section: "webinars", title: "Webinars", lead: "Explore educational discussions and session outlines.", action: "All webinars" },
  { section: "articles", title: "Articles & insights", lead: "Understand ideas and their practical implications.", action: "All articles" },
  { section: "careers", title: "Discover career opportunities", lead: "Understand professions, industries and roles.", action: "All career guides" },
  { section: "projects", title: "Learn through practical projects", lead: "Apply your knowledge to realistic challenges.", action: "All projects" },
  { section: "resources", title: "Learning resources", lead: "Explore useful materials and templates.", action: "All resources" }
];
const sections = computed(() => ordered.map(meta => ({
  ...meta, system: systems[meta.section],
  items: data.value?.sections.find(s => s.section === meta.section)?.items.slice(0, 3) ?? []
})));
useHead({ title: "Skillor — Understand business. Build practical skills." });
</script>

<template>
  <div class="home-page">
    <section class="hero-band">
      <div class="shell-width hero-layout">
        <div class="hero-copy">
          <p class="eyebrow"><ExperienceIcon name="courses" :size="20"/> Practical education</p>
          <h1>Understand business. <span>Build practical skills.</span></h1>
          <p class="hero-lead">Explore ideas, develop professional understanding and apply your knowledge to real-world situations.</p>
          <div class="action-row">
            <NuxtLink to="/learn" class="button button-primary">Explore learning<ExperienceIcon name="arrow" :size="18"/></NuxtLink>
            <NuxtLink to="/articles" class="button button-secondary">Read articles<ExperienceIcon name="arrow" :size="18"/></NuxtLink>
          </div>
        </div>
        <LearningIllustration/>
      </div>
    </section>
    <div class="shell-width home-content">
      <section v-if="config.reviewProfile !== 'combined'" class="scope-note" aria-label="Review focus">
        <div><strong>{{ scope.title }}</strong><p>{{ scope.description }}</p></div>
        <NuxtLink class="text-action" :to="scope.target">Inspect this scope<ExperienceIcon name="arrow" :size="18"/></NuxtLink>
      </section>
      <section aria-labelledby="explore-heading" class="home-section">
        <div class="section-heading"><div><p class="eyebrow">Find your direction</p><h2 id="explore-heading">Explore Skillor</h2></div><p>Six independent ways to learn and discover.</p></div>
        <ul class="explore-grid">
          <li v-for="item in destinations" :key="item.section" :data-system="item.system">
            <NuxtLink :to="'/' + item.section" class="explore-link">
              <span class="category-art"><ExperienceIcon :name="item.system" :size="44" weight="duotone"/></span>
              <span class="explore-copy"><strong>{{ sectionNames[item.section] }}</strong><span>{{ descriptions[item.section] }}</span></span>
              <ExperienceIcon class="explore-arrow" name="arrow" :size="20"/>
            </NuxtLink>
          </li>
        </ul>
      </section>
      <div v-if="error" class="directory-feedback feedback-error" role="alert"><p>Educational previews could not be loaded. You can still explore the directories above.</p><button class="button button-secondary" type="button" @click="refresh()">Try again</button></div>
      <template v-else>
        <section v-for="section in sections" :key="section.section" class="home-section home-collection" :data-system="section.system" :aria-labelledby="'home-' + section.section">
          <div class="section-heading">
            <div><h2 :id="'home-' + section.section">{{ section.title }}</h2><p class="home-section-lead">{{ section.lead }}</p></div>
            <NuxtLink class="text-action" :to="'/' + section.section">{{ section.action }}<ExperienceIcon name="arrow" :size="18"/></NuxtLink>
          </div>
          <div v-if="section.items.length" class="feature-grid home-collection-grid"><ContentCard v-for="item in section.items" :key="item.to" :item="item"/></div>
          <p v-else class="home-empty">No items are available in this preview.</p>
        </section>
      </template>
      <section class="home-section guidance-band" aria-labelledby="home-guidance">
        <div><h2 id="home-guidance">Need educational guidance?</h2><p class="home-section-lead">Explore learning interests and career questions.</p></div>
        <NuxtLink to="/guidance" class="text-action">Explore guidance<ExperienceIcon name="arrow" :size="18"/></NuxtLink>
      </section>
    </div>
  </div>
</template>
