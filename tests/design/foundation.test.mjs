import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('../../app/assets/css/foundation.css',import.meta.url),'utf8');
const tokens=Object.fromEntries([...css.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m=>[m[1],m[2].trim()]));
function value(n){const v=tokens[n];if(!v)throw Error('Missing '+n);return v.startsWith('var(--')?value(v.slice(6,-1)):v;}
function luminance(c){const s=c.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*s[0]+.7152*s[1]+.0722*s[2];}
function contrast(a,b){const x=luminance(value(a)),y=luminance(value(b));return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const expected={"navy":"#142C42","cyan":"#10D5EF","bright-blue":"#087CF0","royal":"#0054DF","deep-blue":"#0045BA","white":"#FFFFFF","cool":"#F5F7FA","warm":"#F7F5F0","selected":"#EAF2FF","charcoal":"#263442","slate":"#526477","border":"#DCE3EB","teal":"#147D80","teal-soft":"#E8F5F3","amber":"#B45309","amber-soft":"#FFF3E3","violet":"#7355AD","violet-soft":"#F1ECFA","rose":"#A34B63","rose-soft":"#FBEFF3","forest":"#39734D","forest-soft":"#EDF5ED","success":"#15803D","success-soft":"#F0FDF4","warning-soft":"#FFFBEB","error":"#B91C1C","error-soft":"#FEF2F2","disabled":"#E2E8F0","disabled-text":"#64748B"};
for(const [n,v] of Object.entries(expected))test('approved palette '+n,()=>assert.equal(value('palette-'+n),v));
const pairs=[['heading','canvas'],['text','canvas'],['text-muted','canvas'],['text-muted','surface'],['text-muted','surface-warm'],['action','canvas'],['action-text','action'],['action-text','action-hover'],['articles','articles-bg'],['learn-text','learn-bg'],['careers','careers-bg'],['projects','projects-bg'],['webinars','webinars-bg'],['resources','resources-bg'],['success','success-bg'],['warning','warning-bg'],['error','error-bg'],['info','info-bg']];
for(const [a,b] of pairs)test('normal text '+a+' / '+b,()=>assert.ok(contrast('sk-'+a,'sk-'+b)>=4.5));
test('teal is not used as normal text on teal tint',()=>assert.ok(contrast('sk-learn','sk-learn-bg')<4.5));
test('logo cyan is decorative',()=>assert.ok(contrast('sk-logo-start','sk-canvas')<3));
test('focus and input boundary contrast',()=>{assert.ok(contrast('sk-focus','sk-canvas')>=3);assert.ok(contrast('sk-control-border','sk-canvas')>=3);});
test('light only, four-pixel spacing and responsive foundation',()=>{assert.match(css,/color-scheme: light/);for(const n of [4,8,12,16,24,32,48,64,96])assert.equal(tokens['sk-space-'+n],n/16+'rem');assert.match(css,/prefers-reduced-motion: reduce/);});
