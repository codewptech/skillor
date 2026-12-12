import test from 'node:test';import assert from 'node:assert/strict';import {PrismaClient} from '@prisma/client';import {directory,search,detail,models,input} from '../../server/utils/discovery.mjs';
test('bounded query and invalid category',()=>assert.deepEqual(input({q:'x'.repeat(300),category:'<script>',page:'9999',sort:'unknown'}),{text:'x'.repeat(200),category:'',page:500,sort:'latest'}));
test('six independent delegates, no universal topic table',()=>assert.equal(new Set(Object.values(models)).size,6));
test('actual isolated PostgreSQL migration and publication boundary',{skip:process.env.SKILLOR_CONTENT_TEST_DATABASE!=='1'},async()=>{
 const db=new PrismaClient();try{
 const now=new Date();const common={title:'Unique discovery fixture',slug:'fixture',summary:'Safe public metadata',bodyMarkdown:'SECRET_BODY_FIXTURE',status:'PUBLISHED',publishedAt:now,reviewedAt:now};
 const rows=[];
 for(const [domain,name] of Object.entries(models)){const category=await db[name+'Category'].create({data:{slug:'finance',label:'Finance'}});const r=await db[name].create({data:{...common,access:'ACCOUNT',memberships:{create:{categoryId:category.id}}}});rows.push([domain,r]);await db[name].create({data:{...common,status:'DRAFT',publishedAt:null,reviewedAt:null}});await db[name].create({data:{...common,referenceOnly:true}});await db[name].create({data:{...common,publishedAt:new Date(now.getTime()+86400000)}});const d=await directory(db,domain,{q:'Finance',category:'finance'},now);assert.equal(d.total,1);assert.equal(d.records[0].publicId,r.publicId);assert.equal(r.id[14],'7');assert.equal(r.publicId[14],'4');assert.ok(!JSON.stringify(d).includes('SECRET_BODY_FIXTURE'));assert.equal((await detail(db,domain,r.publicId,now)).bodyMarkdown,null);}
 const course=rows.find(([d])=>d==='learn')[1],mod=await db.courseModule.create({data:{courseId:course.id,title:'Module',position:1}});await db.lesson.create({data:{...common,moduleId:mod.id,position:1}});const all=await search(db,{q:'Unique discovery fixture'},now);assert.equal(all.total,7);assert.ok(all.records.some(x=>x.type==='lesson'));assert.ok(!JSON.stringify(all).includes('SECRET_BODY_FIXTURE'));
 const article=rows.find(([d])=>d==='articles')[1];await db.article.update({where:{id:article.id},data:{access:'PUBLIC'}});assert.equal((await detail(db,'articles',article.publicId,now)).bodyMarkdown,'SECRET_BODY_FIXTURE');
 await db.article.update({where:{id:article.id},data:{status:'ARCHIVED'}});assert.equal(await detail(db,'articles',article.publicId,now),null);assert.equal((await search(db,{q:'Unique discovery fixture',type:'articles'},now)).total,0);
 await assert.rejects(db.article.create({data:{...common,reviewedAt:null}}));await assert.rejects(db.article.create({data:{...common,slug:'bad slug'}}));
 await db.course.update({where:{id:course.id},data:{status:'ARCHIVED'}});assert.equal((await search(db,{q:'Unique discovery fixture',type:'lesson'},now)).total,0);
 }finally{await db.$disconnect()}
});
