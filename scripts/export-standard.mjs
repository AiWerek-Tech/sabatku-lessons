import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import path from 'node:path';
import assert from 'node:assert/strict';

// Produce a separate, reviewable v1 library edition for clients predating -std.
const {values:{period,output}}=parseArgs({options:{period:{type:'string'},output:{type:'string'}}});
assert(/^\d{4}-q[1-4]$/.test(period),'--period YYYY-qN');
const repo=fileURLToPath(new URL('../',import.meta.url));
const id=period+'-std', key='ss-dewasa-'+period;
const src=path.join(repo,'content/id/adult-standard',id);
const target=path.resolve(output || path.join(repo,'drafts',period,'books'),key);
const read=f=>JSON.parse(readFileSync(f,'utf8'));
const e=read(path.join(src,'edition.json'));
assert(e.id===id && e.programId==='adult-standard' && e.locale==='id' && e.publicationStatus==='published');
assert(e.bookExport?.offlineAllowed===true && e.bookExport.permissionNote?.trim() && e.bookExport.author?.trim() &&
  /^[1-9]\d*$/.test(e.bookExport.revision),'Specify bookExport author, revision, offlineAllowed and permissionNote for the library.');
assert(!existsSync(target),'Select a fresh export directory with --output. Never overwrite an earlier revision.');
assert(e.cover?.startsWith('editions/'+id+'/assets/') && /^[\w.-]+\.(?:png|jpe?g|webp)$/.test(path.basename(e.cover)));
const cover='assets/'+path.basename(e.cover);
const title='Sekolah Sabat Dewasa Standar · '+period.replace('-q',' Triwulan ')+' · '+e.title;
const work={kind:'work',id:'work:'+key,key,title,author:e.bookExport.author};
const nodes=[], bodies=new Map();
function add(node,body) {
  assert(body.trim() && !body.includes('GANTI DENGAN'),node.id);
  node.file='nodes/'+node.id+'.md';
  nodes.push(node);
  bodies.set(node.file,body);
}
let order=0;
for(const field of ['introductionFile','publicationNotesFile']) if(e[field]){
  assert(/^[\w-]+\.md$/.test(e[field]));
  add({id:'intro-'+order,title:field==='introductionFile'?'Pendahuluan':'Catatan penerbit',nodeType:'front-matter',order:order++},readFileSync(path.join(src,e[field]),'utf8'));
}
for(let n=1;n<=e.lessonCount;n++){
  const unit='lesson-'+String(n).padStart(2,'0');
  const lesson=read(path.join(src,unit,'lesson.json'));
  assert(lesson.id===unit && lesson.readings.length===7);
  const heading='Pelajaran '+n+' · '+lesson.title;
  add({id:unit,title:heading,nodeType:'part',order:order++},lesson.startDate+' – '+lesson.endDate);
  for(const [index,r] of [...lesson.readings,...(lesson.supplementaryReadings??[])].entries()){
    assert(/^[a-z0-9-]+\.md$/.test(r.file));
    const body=readFileSync(path.join(src,unit,r.file),'utf8');
    const text=body.replace(/!\[([^\]]*)\]\((?:\.\.\/)+assets\/([\w.-]+)\)/g,(_,alt,file)=>
      '!['+alt+'](https://aiwerek-tech.github.io/sabatku-lessons/editions/'+id+'/assets/'+file+')');
    add({id:unit+'-'+r.key,parentId:unit,title:(r.date?r.date+' · ':'')+r.title,nodeType:'section',order:index},text);
  }
}
const edition={kind:'edition',id:'edition:'+key+':id:sabatku',key:key+'-id',workId:work.id,locale:'id',title,
  description:e.description,revision:String(e.bookExport.revision),status:'published',
  rights:{status:'verified',attribution:e.attribution,permissionNote:e.bookExport.permissionNote,offlineAllowed:true},
  primaryThemeId:'biblical-studies',themeIds:['biblical-studies'],collectionIds:[],audienceIds:['all'],cover,nodes};
mkdirSync(path.join(target,'nodes'),{recursive:true});
mkdirSync(path.join(target,'assets'));
copyFileSync(path.join(src,cover),path.join(target,cover));
for(const [file,body] of bodies) writeFileSync(path.join(target,file),body,{flag:'wx'});
for(const data of [work,edition]) writeFileSync(path.join(target,data.kind+'.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
console.log(target,nodes.length,'nodes');
