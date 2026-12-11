<script setup lang="ts">
import type {LearningAction,MediaReference} from "../../../shared/reference-view";
import {formatBytes,fileFormat} from "~/utils/content-format";
import SignInPrompt from "./SignInPrompt.vue";
const props=defineProps<{canonical:string;publicId?:string;actions?:LearningAction[];attachments?:MediaReference[];authenticated?:boolean}>();
const downloads=computed(()=>props.attachments?.filter(a=>!a.presentation||a.presentation==="DOWNLOAD")||[]);
const pending=ref(false),message=ref(""),needSignIn=ref(false);
async function run(action:string){
 if(pending.value)return;
 pending.value=true;message.value="";needSignIn.value=false;
 try{const result=await $fetch<{url?:string;registered?:boolean}>("/api/v1/learning-action",{method:"POST",body:{action,publicId:props.publicId}});
 if(result.url){await navigateTo(result.url,{external:true});return}
 if(result.registered){message.value="Registration confirmed.";await refreshNuxtData()}
 }catch(e){const error=e as {statusCode?:number;data?:{statusCode?:number;statusMessage?:string}};if((error.statusCode||error.data?.statusCode)===401)needSignIn.value=true;else message.value=error.data?.statusMessage||"This action is currently unavailable."}finally{pending.value=false}
}
function download(id:string){if(!props.authenticated){needSignIn.value=true;return}window.location.assign("/api/v1/download/"+encodeURIComponent(id))}
</script>
<template><section v-if="actions?.length||downloads.length" class="learning-actions">
 <div v-if="actions?.length" class="action-row"><button v-for="a in actions" :key="a.action" class="button button-primary" type="button" :disabled="pending" @click="run(a.action)">{{a.label}}</button></div>
 <template v-if="downloads.length"><h2>Resources and attachments</h2><ul><li v-for="file in downloads" :key="file.publicId"><button class="button button-secondary" type="button" @click="download(file.publicId)">Download {{file.label}}</button> <span>{{fileFormat(file.asset.fileName)}} · {{formatBytes(file.asset.size)}}</span></li></ul></template>
 <p v-if="message" role="status">{{message}}</p><SignInPrompt v-if="needSignIn" :return-to="canonical" :available="true"/>
</section></template>
