// The only shared elements are read utilities and safe output shape, not content taxonomy.
export const models=Object.freeze({"learn":"course","articles":"article","careers":"careerGuide","projects":"project","webinars":"webinar","resources":"resource"});
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,SLUG=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function published(now=new Date()){return {status:'PUBLISHED',referenceOnly:false,publishedAt:{lte:now},reviewedAt:{not:null}};}
export function input(q={}){const text=typeof q.q==='string'?q.q.trim().slice(0,200):'';const category=typeof q.category==='string'&&q.category.length<=100&&SLUG.test(q.category)?q.category:'';const sort=q.sort==='title'?'title':'latest';const page=typeof q.page==='string'&&/^[1-9][0-9]{0,3}$/.test(q.page)?Math.min(500,Number(q.page)):1;return {text,category,sort,page};}
const select={publicId:true,slug:true,title:true,summary:true,publishedAt:true,access:true,memberships:{select:{category:{select:{slug:true,label:true}}}}};
const safe=r=>({publicId:r.publicId,slug:r.slug,title:r.title,summary:r.summary,publishedAt:r.publishedAt.toISOString(),access:r.access==='ACCOUNT'?'account':'public',categories:(r.memberships||[]).map(x=>({id:x.category.slug,label:x.category.label}))});
const order=sort=>sort==='title'?[{title:'asc'},{publicId:'asc'}]:[{publishedAt:'desc'},{publicId:'asc'}];
const queryMatch=(text,categoryEnabled=true)=>text?{OR:[{title:{contains:text,mode:'insensitive'}},{summary:{contains:text,mode:'insensitive'}},...(categoryEnabled?[{memberships:{some:{category:{label:{contains:text,mode:'insensitive'}}}}}]:[])]}:{};
const isDomain=d=>Object.hasOwn(models,d);
export async function directory(db,domain,query={},now=new Date()){
 if(!isDomain(domain))throw Error('Unknown domain');const {text,category,sort,page}=input(query),name=models[domain],model=db[name],categoryModel=db[name+'Category'];const base=published(now);
 const where={...base,...queryMatch(text),...(category?{memberships:{some:{category:{OR:[{slug:category},{parent:{slug:category}}]}}}}:{})};
 const [records,total,categories]=await Promise.all([model.findMany({where,select,orderBy:order(sort),skip:(page-1)*12,take:12}),model.count({where}),categoryModel.findMany({where:{memberships:{some:{content:base}}},select:{slug:true,label:true},orderBy:{label:'asc'}})]);
 return {records:records.map(safe),total,categories:categories.map(x=>({id:x.slug,label:x.label})),page,reference:false};
}
export async function search(db,q={},now=new Date()){
 const {text,page}=input(q),type=typeof q.type==='string'?q.type:'';
 if(!text)return {records:[],total:0,page,reference:false};
 if(type&&!isDomain(type)&&type!=='lesson')throw Error('Unknown content type');
 const base=published(now),limit=Math.min(120,page*12);const chosen=Object.keys(models).filter(d=>!type||type===d);
 const results=await Promise.all(chosen.map(async d=>{const model=db[models[d]],where={...base,...queryMatch(text)};const [rows,count]=await Promise.all([model.findMany({where,select,orderBy:order('latest'),take:limit}),model.count({where})]);return {rows:rows.map(r=>({...safe(r),type:d,path:'/'+d+'/'+r.publicId+'/'+r.slug})),count};}));
 if(!type||type==='lesson'){const where={...base,...queryMatch(text,false),module:{course:base}};const [rows,count]=await Promise.all([db.lesson.findMany({where,select:{publicId:true,slug:true,title:true,summary:true,publishedAt:true,access:true,module:{select:{course:{select:{publicId:true,slug:true}}}}},orderBy:order('latest'),take:limit}),db.lesson.count({where})]);results.push({rows:rows.map(r=>({...safe(r),type:'lesson',path:'/learn/'+r.module.course.publicId+'/'+r.module.course.slug+'/lessons/'+r.publicId+'/'+r.slug})),count});}
 // Merge bounded per-domain results; deep pages are deliberately capped at ten.
 const rows=results.flatMap(x=>x.rows).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)||a.publicId.localeCompare(b.publicId));const actualPage=Math.min(page,10);return {records:rows.slice((actualPage-1)*12,actualPage*12),total:Math.min(120,results.reduce((a,x)=>a+x.count,0)),page:actualPage,reference:false};
}
export async function detail(db,domain,id,now=new Date()){
 if(!isDomain(domain)||!UUID.test(id))return null;const model=db[models[domain]],where={...published(now),publicId:id.toLowerCase()};const row=await model.findFirst({where,select});if(!row)return null;const result=safe(row);
 // Body is selected separately with a PUBLIC predicate; never select protected text for guest discovery.
 const body=await model.findFirst({where:{...where,access:'PUBLIC'},select:{bodyMarkdown:true}});
 return {...result,bodyMarkdown:body?.bodyMarkdown??null};
}
