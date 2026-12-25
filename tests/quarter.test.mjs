import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,writeFileSync,cpSync,mkdirSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

test('Indonesian cross-year quarter, published fallback, companions and legacy book', async t=>{
  const root=mkdtempSync(join(tmpdir(),'ss-quarter-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const repo=fileURLToPath(new URL('../',import.meta.url));
  cpSync(join(repo,'scripts'),join(root,'scripts'),{recursive:true});
  const run=(script,...args)=>execFileSync(process.execPath,['scripts/'+script+'.mjs',...args],{cwd:root,stdio:'pipe'});
  const read=f=>JSON.parse(readFileSync(join(root,f),'utf8'));
  const save=(f,o)=>writeFileSync(join(root,f),JSON.stringify(o));
  const generate=()=>run('quarter','--year','2027','--quarter','1','--start','2026-12-26');
  generate();
  const draft='drafts/2027-q1/id/', std='adult-standard/2027-q1-std', dir=draft+std;
  assert.equal(read(dir+'/lesson-01/lesson.json').endDate,'2027-01-01');
  assert.equal(read(dir+'/lesson-13/lesson.json').endDate,'2027-03-26');
  assert.equal(read(draft+'inverse/2027-q1-inverse/edition.json').startDate,'2026-12-27');
  assert.equal(read(draft+'adult-egw-notes/2027-q1-egw/edition.json').lessons[0].companionReadings[0].adultStandardId,
    'adult-standard:id:2027-01:lesson-01:sabbath');
  const edition=read(dir+'/edition.json');
  Object.assign(edition,{title:'Contoh',sourceName:'Test',attribution:'Test attribution',rightsStatement:'Test only',description:'Edisi uji internal',
    cover:'editions/2027-q1-std/assets/cover.png',publicationStatus:'published',
    bookExport:{offlineAllowed:true,author:'Test author',revision:'1',permissionNote:'Test fixture only, never published'}});
  save(dir+'/edition.json',edition);
  writeFileSync(join(root,dir,'assets/cover.png'),Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4////fwAJ+wP9KobjigAAAABJRU5ErkJggg==','base64'));
  for(const row of edition.lessons){
    const lesson=read(dir+'/'+row.file);
    lesson.title='Pekan '+row.id;
    for(const day of lesson.readings){
      day.title='Hari '+day.key;
      writeFileSync(join(root,dir,row.id,day.file),'Materi uji '+day.date);
    }
    save(dir+'/'+row.file,lesson);
  }
  generate();
  assert.equal(read(dir+'/edition.json').title,'Contoh');
  for(const program of ['adult-supplements','cornerstone-supplements','powerpoints-supplements',std]){
    cpSync(join(root,draft,program),join(root,'content/id',program),{recursive:true});
  }
  run('build-content');
  const published=read('public/catalog.json').programs.find(p=>p.id==='adult-standard');
  assert.equal(published.editions[0].id,'2027-q1-std');
  assert.equal(read('public/editions/2027-q1-std/index.json').lessons.length,13);
  const books=join(repo,'../sabatku-books');
  const output=join(root,'legacy/content/id');
  run('export-standard','--period','2027-q1','--output',output);
  assert.equal(read('legacy/content/id/ss-dewasa-2027-q1/edition.json').nodes.length,104);
  if(existsSync(join(books,'node_modules/ajv'))){
    for(const name of ['repository.json','contracts']) cpSync(join(books,name),join(root,'legacy',name),{recursive:true});
    const {build}=await import('../../sabatku-books/scripts/build-content.mjs');
    build(join(root,'legacy'),{write:false});
  }
  const file='content/id/'+std+'/lesson-01/lesson.json';
  save(file,{...read(file),startDate:'2027-01-01'});
  assert.throws(()=>run('build-content','--check'),/sequence and dates/);
});
