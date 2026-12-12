<script setup lang="ts">
const accents = [
  {name:'Teal',key:'teal'}, {name:'Amber',key:'amber'}, {name:'Violet',key:'violet'},
  {name:'Muted rose',key:'rose'}, {name:'Forest green',key:'forest'}, {name:'Royal blue',key:'royal'}
]
const states = [
  {name:'Success',key:'success',message:'Changes saved'},
  {name:'Warning',key:'warning',message:'Review required'},
  {name:'Error',key:'error',message:'Check this value'},
  {name:'Information',key:'info',message:'Additional guidance'}
]
const brand = [
  {name:'Navy',key:'navy',hex:'#142C42'}, {name:'Cyan',key:'cyan',hex:'#10D5EF'},
  {name:'Bright blue',key:'bright-blue',hex:'#087CF0'}, {name:'Royal blue',key:'royal',hex:'#0054DF'}
]
const value = ref('')
const selected = ref(false)
</script>
<template>
  <main class="d001-review">
    <header class="review-header"><span>Skillor</span><span class="muted">D001 · Colour system review</span></header>
    <section class="hero">
      <p class="eyebrow">Approved visual direction</p>
      <h1>Balanced, professional colour.</h1>
      <p>Neutral surfaces, navy typography, royal blue interactions and restrained complementary accents. This is a review specimen, not the final homepage.</p>
      <div class="controls"><button class="primary" type="button" @click="selected = !selected">{{ selected ? 'Selected' : 'Primary action' }}</button><a class="secondary" href="#accents">Explore accents</a></div>
    </section>
    <section aria-labelledby="brand"><h2 id="brand">Brand colours</h2><p class="muted">Cyan and bright blue are decorative, not normal-size text.</p>
      <div class="swatches"><article v-for="item in brand" :key="item.key"><div class="swatch" :style="{background:'var(--palette-'+item.key+')'}"></div><strong>{{item.name}}</strong><small>{{item.hex}}</small></article></div>
    </section>
    <section aria-labelledby="accents"><h2 id="accents">Complementary accents</h2><p class="muted">Illustrative colour pairings, not final taxonomy assignments.</p>
      <div class="accent-grid"><article v-for="item in accents" :key="item.key" class="accent-card"><div class="accent-sample" :style="{background:'var(--sk-accent-'+item.key+'-bg)'}"><span class="accent-dot" :style="{background:'var(--sk-accent-'+item.key+')'}" aria-hidden="true"></span><strong>{{item.name}}</strong></div><p>Neutral text on a restrained tint.</p></article></div>
    </section>
    <section aria-labelledby="functional"><h2 id="functional">Functional colour states</h2><div class="status-grid"><div v-for="item in states" :key="item.key" class="status" :style="{color:'var(--sk-'+item.key+')',background:'var(--sk-'+item.key+'-bg)'}"><strong>{{item.name}}</strong><span>{{item.message}}</span></div></div></section>
    <section aria-labelledby="interaction"><h2 id="interaction">Interaction and contrast</h2><div class="sample-controls"><label for="d001-value">Input example</label><input id="d001-value" v-model="value" placeholder="Type here"><div class="controls"><button class="primary" type="button" @click="selected = !selected" :aria-pressed="selected">{{selected ? 'Deselect' : 'Select'}}</button><button type="button" disabled>Disabled action</button><a href="#brand">Inline reading link</a></div><p :class="['selection',selected?'chosen':'']">{{selected?'Selected state':'Neutral state'}}</p></div></section>
    <footer>Skillor · D001 review specimen. Typography, spacing, logo assets, navigation and homepage layout receive separate reviews.</footer>
  </main>
</template>
<style scoped>
.d001-review{font:16px/1.55 system-ui,sans-serif;max-width:72rem;margin:auto;padding:1.25rem;box-sizing:border-box}
.review-header{display:flex;justify-content:space-between;gap:1rem;align-items:center;padding:.5rem 0 1.5rem;color:var(--sk-heading);font-weight:700;flex-wrap:wrap}
.hero{background:var(--sk-surface-warm);padding:clamp(1.5rem,5vw,4rem);border-radius:.75rem}
.eyebrow{font-weight:700;color:var(--sk-text-muted);font-size:.875rem}
h1,h2,strong{color:var(--sk-heading)}h1{font-size:clamp(2rem,5vw,3.5rem);line-height:1.12;margin:.4rem 0 1rem;max-width:18ch}
.hero p:not(.eyebrow){max-width:58ch}section:not(.hero){margin-top:3rem}h2{font-size:1.4rem;margin-bottom:.5rem}.muted,small{color:var(--sk-text-muted)}
.controls{display:flex;flex-wrap:wrap;align-items:center;gap:1rem;margin-top:1.25rem}
button,.secondary{font:inherit;padding:.65rem 1rem;border:1px solid var(--sk-control-border);border-radius:.4rem;cursor:pointer;text-decoration:none;background:var(--sk-canvas);color:var(--sk-action)}
.primary{background:var(--sk-action);color:var(--sk-action-text);border-color:var(--sk-action)}.primary:hover{background:var(--sk-action-hover);border-color:var(--sk-action-hover)}
button:disabled{background:var(--sk-disabled);color:var(--sk-disabled-text);cursor:not-allowed}
.swatches,.accent-grid,.status-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr));gap:1rem;margin-top:1rem}
.swatches article,.accent-card,.sample-controls{border:1px solid var(--sk-border);padding:1rem;border-radius:.5rem;background:var(--sk-canvas)}
.swatch{height:4rem;border-radius:.25rem;margin-bottom:.8rem}.swatches small{display:block}
.accent-sample{display:flex;gap:.65rem;align-items:center;padding:.75rem;border-radius:.25rem}.accent-dot{width:1rem;height:1rem;border-radius:50%;flex:none}
.accent-card p{color:var(--sk-text-muted);font-size:.875rem;margin-bottom:0}
.status{display:flex;flex-direction:column;padding:1rem;border-radius:.4rem}.status strong{color:inherit}
.sample-controls label{display:block;margin-bottom:.4rem;font-weight:600}
input{font:inherit;box-sizing:border-box;max-width:100%;padding:.6rem;border:1px solid var(--sk-control-border);border-radius:.3rem;color:var(--sk-text);background:var(--sk-canvas)}
.selection{padding:.8rem;background:var(--sk-surface);border:1px solid var(--sk-border)}.chosen{background:var(--sk-surface-selected);border-color:var(--sk-action)}
footer{margin-top:3rem;padding:1rem 0;border-top:1px solid var(--sk-border);color:var(--sk-text-muted);font-size:.875rem}
</style>
