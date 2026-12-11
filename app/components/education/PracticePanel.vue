<script setup lang="ts">
import type {PracticeReference} from "../../../shared/reference-view";
import SignInPrompt from "./SignInPrompt.vue";
const props=defineProps<{questions:PracticeReference[];available:boolean;authenticated?:boolean;canonical:string}>();
const open=ref(false),answers=ref<Record<string,number[]>>({}),numbers=ref<Record<string,string>>({}),feedback=ref<Record<string,string>>({}),pending=ref("");
function select(id:string,i:number,multiple:boolean){const selected=answers.value[id]||[];answers.value[id]=multiple?(selected.includes(i)?selected.filter(x=>x!==i):[...selected,i]):[i]}
async function check(q:PracticeReference){
 if(pending.value)return;
 const value=q.kind==="NUMERIC"?Number(numbers.value[q.publicId]):answers.value[q.publicId]||[];
 if(q.kind==="NUMERIC"&&!numbers.value[q.publicId]?.trim()){feedback.value[q.publicId]="Enter a number.";return}
 pending.value=q.publicId;
 try{const r=await $fetch<{correct:boolean;explanation:string}>("/api/v1/learning-action",{method:"POST",body:{action:"practice",publicId:q.publicId,answer:value}});feedback.value[q.publicId]=(r.correct?"Correct. ":"Not quite. ")+r.explanation}catch{feedback.value[q.publicId]="Unable to check this answer. Please try again."}finally{pending.value=""}
}
</script>
<template><section v-if="available" class="learning-actions"><button class="button button-secondary" type="button" :aria-expanded="open" @click="open=!open">Practice</button><template v-if="open"><SignInPrompt v-if="!authenticated" :return-to="canonical" :available="true"/><template v-else><fieldset v-for="q in questions" :key="q.publicId" class="practice-question"><legend>{{q.prompt}}</legend><p v-if="q.stimulus">{{q.stimulus}}</p><label v-if="q.kind==='NUMERIC'">Your answer <input v-model="numbers[q.publicId]" class="field" inputmode="decimal" type="number" step="any"></label><label v-for="(choice,i) in q.kind==='NUMERIC'?[]:q.choices" :key="i"><input :type="q.kind==='SINGLE'?'radio':'checkbox'" :name="q.publicId" :checked="(answers[q.publicId]||[]).includes(i)" @change="select(q.publicId,i,q.kind==='MULTIPLE')"> {{choice}}</label><button class="button button-primary" type="button" :disabled="!!pending" @click="check(q)">Check answer</button><p v-if="feedback[q.publicId]" role="status">{{feedback[q.publicId]}}</p></fieldset></template></template></section></template>
