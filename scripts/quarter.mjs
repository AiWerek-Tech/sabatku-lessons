import { parseArgs } from 'node:util';
import { mkdirSync, writeFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const {values:{year, quarter, start, audit, root, weeks='13'}} = parseArgs({options:{
  year:{type:'string'}, quarter:{type:'string'}, start:{type:'string'}, audit:{type:'boolean'},
  root:{type:'string'}, weeks:{type:'string'}
}});
assert(/^\d{4}$/.test(year) && /^[1-4]$/.test(quarter) && /^(13|14)$/.test(weeks), 'Use --year YYYY --quarter 1..4 [--weeks 13|14]');
const repo=fileURLToPath(new URL('../',import.meta.url));
const period=year+'-q'+quarter, primary=year+'-0'+quarter;
const dest=path.resolve(root || path.join(repo,'drafts'),period,'id');
const read=f=>JSON.parse(readFileSync(f,'utf8'));
const write=(f,data)=>{
  mkdirSync(path.dirname(f),{recursive:true});
  if (!existsSync(f)) writeFileSync(f,typeof data==='string'?data:JSON.stringify(data,null,2)+'\n',{flag:'wx'});
};
const num=n=>String(n).padStart(2,'0');
const weekId=n=>'lesson-'+num(n);
const days=['sabbath','sunday','monday','tuesday','wednesday','thursday','friday'];
const sunday=[...days.slice(1),'sabbath'];
const plus=(date,n)=>new Date(Date.parse(date)+86400000*n).toISOString().slice(0,10);
const index=path.join(dest,'plan.json');
if (audit) {
  let incomplete=0;
  for (const row of read(index).programs) {
    const live=path.join(repo,'content/id',row.folder);
    const dir=existsSync(path.join(live,'edition.json'))?live:path.join(dest,row.folder);
    const edition=read(path.join(dir,'edition.json'));
    const files=readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.md'));
    const filled=files.filter(f=>readFileSync(path.join(dir,f),'utf8').trim()).length;
    if (edition.partial && edition.publicationStatus==='published') {
      console.log(edition.id,'Terbit sebagian',edition.lessonCount+'/'+edition.plannedLessons,'sampai',edition.endDate);
      incomplete++;
      continue;
    }
    const ready=files.length>0 && filled===files.length && edition.publicationStatus==='published' &&
      edition.title && edition.sourceName && edition.attribution && edition.rightsStatement &&
      (row.units===0 || (edition.lessons?.length ?? edition.lessonCount)===row.units);
    if(!ready) incomplete++;
    console.log(edition.id,filled+'/'+files.length,ready?'Periksa dengan npm run validate':'Belum siap');
  }
  for(const folder of ['adult-supplements','cornerstone-supplements','powerpoints-supplements']){
    const live=path.join(repo,'content/id',folder,period);
    const dir=existsSync(path.join(live,'collection.json'))?live:path.join(dest,folder,period);
    const collection=read(path.join(dir,'collection.json'));
    const resources=collection.lessons.flatMap(l=>read(path.join(dir,l.manifest)).resources);
    const count=resources.filter(r=>r.publicationStatus==='published' && r.formats.length).length;
    console.log(folder,count+'/'+resources.length);
    if (!count || collection.publicationStatus!=='published') incomplete++;
  }
  if(incomplete) process.exitCode=1;
} else {
  assert(/^\d{4}-\d\d-\d\d$/.test(start) && plus(start,0)===start && new Date(start).getUTCDay()===6,'Start must be an ISO Saturday');
  const end=plus(start,7*Number(weeks)-1);
  assert(end.slice(0,4)===year && Math.ceil(Number(end.slice(5,7))/3)===Number(quarter),'Quarter mismatch');
  if(existsSync(index)) assert(read(index).start===start && read(index).end===end,'Refusing to change existing schedule');
  const programs=[];
  const templates=read(path.join(repo,'scripts/quarter-templates.json'));
  function create(programId,code,order,offset=0,extra={},folder=null){
    const id=period+'-'+code;
    folder??=programId+'/'+id;
    const dir=path.join(dest,folder);
    const annual=extra.structureType==='quarterly-repeat-program';
    const parentTime=extra.bookRole==='parent-time-handout';
    const startDate=annual?year+'-01-01':parentTime?year+'-'+num(quarter*3-2)+'-01':plus(start,offset);
    const endDate=annual?year+'-12-31':parentTime?new Date(Date.UTC(+year,+quarter*3,0)).toISOString().slice(0,10):plus(end,offset);
    const edition={id,programId,locale:'id',publicationStatus:'draft',title:'',description:'',startDate,endDate,
      sourceName:'',attribution:'',rightsStatement:'',...extra,lessons:[]};
    mkdirSync(path.join(dir,'assets'),{recursive:true});
    for(let i=0;order && i<Number(weeks);i++){
      const unit=weekId(i+1), base=path.join(dir,unit);
      const lesson={id:unit,title:'',startDate:plus(startDate,i*7),endDate:plus(startDate,i*7+6)};
      if(['cc','pp','rt'].includes(code)) lesson.discussionDate=plus(lesson.endDate,1);
      const entry={...lesson,file:unit+'/lesson.json'};
      if(code==='egw'){
        lesson.notesFile='notes.md';
        entry.notesFile=unit+'/notes.md';
        entry.companionReadings=days.map(dayKey=>{
          const suffix=':'+unit+':'+dayKey;
          return {dayKey,adultStandardId:'adult-standard:id:'+primary+suffix,
            sabatKuStandardId:'adult-standard:id:'+period+'-std'+suffix,
            adultEasyReadingId:'adult-easy-reading:id:'+period+'-er'+suffix,
            egwNotesId:'adult-egw-notes:id:'+id+suffix};
        });
        write(path.join(base,'notes.md'),'');
      } else {
        lesson.readings=order.map((key,j)=>{
          write(path.join(base,key+'.md'),'');
          const title=code==='inverse'?['inTro','inGest','inTerpret','inSpect','inVite','inSight','inQuire'][j]:'';
          return {key,title,date:plus(lesson.startDate,order.length===7?j:0),file:key+'.md'};
        });
      }
      write(path.join(base,'lesson.json'),lesson);
      edition.lessons.push(entry);
    }
    edition.lessonCount=edition.lessons.length;
    write(path.join(dir,'edition.json'),edition);
    programs.push({folder,units:edition.lessonCount});
  }
  for(const [program,code] of Object.entries({'adult-standard':'std','adult-easy-reading':'er','adult-egw-notes':'egw',cornerstone:'cc',powerpoints:'pp','realtime-faith':'rt'})) create(program,code,days);
  create('inverse','inverse',sunday,1);
  for(const track of ['babies','beginner','kindergarten','primary']){
    for(const role of track==='babies'?['parent','parent-time','teacher']:['student','teacher']){
      if(track==='babies' && quarter!=='1' && role!=='parent-time') continue;
      const template=templates[track+'/'+role];
      const {programId,trackId,bookRole,structureType,dayOrder}=template;
      const order=role==='student'?(track==='beginner'?['story','play','parent-reflection']:sunday):null;
      create(programId,'aij-'+track+'-'+role,order,1,{trackId,bookRole,structureType,dayOrder,cycleId:''},
        'alive-in-jesus/'+track+'/'+(track==='babies'?year+'-annual':period)+'/'+(role==='parent-time' && quarter!=='1'?role+'-q'+quarter:role));
    }
  }
  for(const kind of ['adult','cornerstone','powerpoints']){
    const folder=kind+'-supplements', dir=path.join(dest,folder,period);
    const previous=templates[folder];
    const editionBindings=previous.editionBindings.map(b=>({...b,editionId:b.programId==='adult-standard'?primary:period+'-'+({cornerstone:'cc',powerpoints:'pp','adult-easy-reading':'er'})[b.programId]}));
    const collection={schemaVersion:previous.schemaVersion,id:folder+':id:'+period,title:'Pendamping '+kind+' '+period,locale:'id',
      quarter:period,audienceCategory:previous.audienceCategory,programRole:'supplement',publicationStatus:'draft',revision:1,editionBindings,lessons:[]};
    const model=previous.model;
    for(let i=1;i<=+weeks;i++){
      const lessonId=weekId(i), manifest=lessonId+'/resources.json',studyId=kind+':'+period+':'+lessonId;
      collection.lessons.push({lessonId,manifest});
      const resources=model.resources.map(({key,kind:resourceKind,audienceCategory,programRole,appliesToPrograms,source,editorialType})=>({
        id:kind+'-supplement:id:'+period+':'+lessonId+':'+key,key,title:key+' · Pelajaran '+i,audienceCategory,programRole,
        locale:'id',kind:resourceKind,scope:'weekly',studyId,appliesToPrograms,source:{id:source.id,name:source.name,url:null},
        editorialType,translationTeam:null,attribution:null,rightsStatement:null,publicationStatus:'draft',revision:1,formats:[]}));
      write(path.join(dir,manifest),{schemaVersion:model.schemaVersion,locale:'id',studyId,resources});
    }
    write(path.join(dir,'collection.json'),collection);
  }
  write(index,{period,start,end,programs});
  console.log(dest,programs.length,'programs',start,end);
}
