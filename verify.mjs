// Run locally before committing a release and in Actions before artifact upload.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
process.chdir(path.dirname(fileURLToPath(import.meta.url)));
const read=name=>JSON.parse(fs.readFileSync(name,'utf8'));
const actual=new Set();
function walk(dir){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    if(dir==='.'&&entry.name==='.git')continue;
    const p=path.posix.join(dir,entry.name);
    assert(!entry.isSymbolicLink(),p);
    if(entry.isDirectory())walk(p);
    else{assert(entry.isFile()&&fs.statSync(p).nlink===1,p);actual.add(p)}
  }
}
walk('.');
const release=read('release.json'),db=read('site/catalog.json');
assert.equal(release.repository,'tmhoshiyoru/SnowMoldStudio-Pages');
const fixed=['.gitattributes','.github/workflows/pages.yml','verify.mjs','site/index.html','site/catalog.json','site/app.js','site/studio.css','site/workbench.js'];
const allowed=new Set(['release.json',...fixed]);
function check(a,dir,ext){
  assert(a.path.startsWith(dir+'/')&&a.path===dir+'/'+a.sha256.slice(0,20)+'.'+ext,a.path);
  const p='site/'+a.path;
  assert.equal(release.files[p],a.sha256,p);
  assert.equal(fs.statSync(p).size,a.bytes,p);
  allowed.add(p);
}
const seen=new Set(),frames=new Set(db.frames.map(f=>f.id));
for(const v of db.variants){
  assert(!seen.has(v.key)&&!('source' in v)&&v.frames.length===1&&frames.has(v.frames[0]),v.key);
  seen.add(v.key);
  check(v.model,'models','json');
  const data=read('site/'+v.model.path);
  assert(data.ok&&!('birdPair' in data)&&!('original' in data.models)&&!('raw' in data.models));
  assert(data.models.cup0&&data.models.cup1&&data.models.snow||v.key==='007'||v.key==='027K'&&data.models.pivot&&data.models.clip&&data.loose);
  if(v.thumb)check(v.thumb,'images','png');
  if(!v.export.length){assert(!v.downloads&&!v.guide);continue}
  if(v.key==='027K'){
    assert.deepEqual(v.export,['test']);
    assert.deepEqual(Object.keys(v.downloads).sort(),['cap_loose','cap_nominal','pin','test']);
    check(v.guide,'images','png');check(v.downloads.test,'kits','zip');
    for(const id of ['pin','cap_nominal','cap_loose'])check(v.downloads[id],'parts','stl');
    continue;
  }
  if(v.key==='024D'||/^026[SML]$/.test(v.key)){
    assert.equal(v.frames[0],v.key);
    if(v.key!=='024D'){
      check(v.lockGuide,'images','png');check(v.scaleGuide,'images','png');
      assert(data.assembly);
    }
    if(['024D','026S'].includes(v.key))
    assert.deepEqual(Object.keys(data.inspection).sort(),['gate','now0','now1','shoe']);
    assert.deepEqual(Object.keys(data.models).sort(),['arm0','arm1','clip','cup0','cup0Cut','cup1','cup1Cut','pivot','shoe0','shoe1','snow']);
    check(v.guide,'images','png');check(v.swapGuide,'images','png');
    const parts=['arm','ball','clip','pivot','shoe'],groups=['fitted','fixture','molds','spares'];
    if(v.key!=='024D')groups.push('reuse','upgrade');
    assert.deepEqual([...v.export].sort(),groups.sort());
    assert.deepEqual(Object.keys(v.downloads).sort(),[...groups,...parts].sort());
    for(const k of parts)check(v.downloads[k],'parts','stl');
    for(const k of groups)check(v.downloads[k],'kits','zip');
    continue;
  }
  assert(v.frames[0]==='015L'&&/^(015L|fit-[0-5])$/.test(v.key));
  check(v.guide,'images','png');
  const groups=['fixture','molds','standard6','travel8'],parts=['arm','cupA','cupB','pivot','clip'];
  assert.deepEqual([...v.export].sort(),[...groups].sort());
  assert.deepEqual(Object.keys(v.downloads).sort(),[...groups,...parts].sort());
  for(const id of groups)check(v.downloads[id],'kits','zip');
  for(const id of parts)check(v.downloads[id],'parts','stl');
}
if(db.access){
  assert.deepEqual([...seen].sort(),['001','004','005','007','008A','009B','011S','011T','012S','012T','013L','015L',...'024D 026L 026M 026S 027K'.split(' ')]);
  const {index,files}=db.access;
  assert(files.includes(index)&&new Set(files).size===files.length&&files.length===109&&files.includes(db.access.edition28));
  if(db.access.shortSlide)assert(files.includes(db.access.shortSlide));
  const ivs=new Set();
  for(const h of files){
    assert(/^[a-f0-9]{64}$/.test(h));
    const p='site/sealed/'+h+'.bin';
    assert.equal(release.files[p],h);
    const b=fs.readFileSync(p),iv=b.subarray(0,12).toString('hex');
    assert(b.length>28&&!ivs.has(iv));ivs.add(iv);
    allowed.add(p);
  }
}
for(const id of frames)assert(seen.has(id),id);
assert(seen.has('015L'));
assert.deepEqual([...actual].sort(),[...allowed].sort(),'Unexpected or missing release files');
assert.deepEqual(Object.keys(release.files).sort(),[...allowed].filter(x=>x!=='release.json').sort());
for(const [p,h] of Object.entries(release.files)){
  const b=fs.readFileSync(p);
  assert.equal(createHash('sha256').update(b).digest('hex'),h,p);
  if(p.startsWith('site/')&&/\.(?:js|html|css|json)$/.test(p)){
    const s=b.toString();
    assert(!/localhost|127\.0\.0\.1|X-Snow|\/reviews|\/generate|file:\/\/|C:\\Users|\.3mf\b|scratch\/|\.concord|\.mcp\.json/i.test(s),p);
    if(p.endsWith('.js'))new vm.Script(s);
  }
}
console.log(JSON.stringify({files:actual.size,variants:seen.size,frames:frames.size,downloads:db.variants.reduce((n,v)=>n+Object.keys(v.downloads||{}).length,0)}));
