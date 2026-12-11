import {defineComponent,h} from "vue";
import {Markdown} from "@comark/vue";
import security from "@comark/vue/plugins/security";
import math from "@comark/vue/plugins/math";
import katex from "katex";
const allowed=["p","h1","h2","h3","h4","h5","h6","strong","em","del","blockquote","ul","ol","li","pre","code","table","thead","tbody","tr","th","td","hr","br","a","math"];
const plugins=[math({brackets:true}),security({allowedTags:allowed,allowedProtocols:["https","mailto"],allowDataImages:false})];
function safeLink(value){if(typeof value!=="string"||/[\\\s\u0000-\u001f\u007f]/.test(value)||value.startsWith("//"))return;try{const url=new URL(value,"https://skillor.invalid");if(url.protocol==="https:"&&!url.username&&!url.password||url.protocol==="mailto:")return value}catch{}}
const transform=({tag,props})=>{
 if(tag==="math"&&typeof props.content==="string")return {tag:"skillor-equation",props:{content:props.content,inline:typeof props.class==="string"&&props.class.includes("inline")}};
 const native=allowed.includes(tag)&&tag!=="math"?(tag==="h1"?"h2":tag):"span",safe={};
 if(native==="a"){const href=safeLink(props.href);if(href)safe.href=href}
 if(native==="ol"&&typeof props.start==="number"&&Number.isSafeInteger(props.start)&&props.start>=1)safe.start=props.start;
 return {tag:native,props:safe}
};
const Equation=defineComponent({name:"SkillorEquation",props:{content:{type:String,required:true},inline:Boolean},setup(props){return ()=>{
 const source=props.content,tag=props.inline?"span":"div";
 if(source.length>4000)return h(tag,{class:"math-error"},"Equation is too long.");
 try{return h(tag,{class:props.inline?"math-inline":"math-display",innerHTML:katex.renderToString(source,{displayMode:!props.inline,trust:false,throwOnError:true,maxExpand:500,maxSize:20,strict:"error",output:"htmlAndMathml"})})}
 catch{return h(tag,{class:"math-error"},"Invalid or unsupported equation: "+source)}
}}});
// HTML, arbitrary components, bindings, frontmatter and attribute plugins are disabled.
// Only the math plugin can create the recognized equation AST; the final transform
// strips arbitrary props. KaTeX alone generates equation HTML from bounded untrusted text.
const options={registerDefaultPlugins:false,autoClose:false};
export const EducationalMarkdownRenderer=defineComponent({name:"EducationalMarkdownRenderer",props:{value:{type:String,required:true}},setup(props){return ()=>h("div",{class:"educational-markdown"},[h(Markdown,{value:props.value,options,plugins,components:{"skillor-equation":Equation},transformNode:transform})])}});
