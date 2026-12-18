// Both editions resolve the same variant and group before using their verified download adapters.
const caps={pin:'中央銷',cap_nominal:'名義帽 ±3°',cap_loose:'寬鬆帽 ±4.5°'};
const recent=['026S','026M','027K','026-heart','026L'];
const categories=['全部','最新上架','完整雪球夾','替換模具','升級套件','維修備品','研究與歷史版本'];
const historical=v=>!v.export.length||['026L','004','022Q','023D','024D'].includes(v.frames[0])||appearance(v).includes('退件');
const visibleVersion=v=>v===variant||!historical(v)||$('showAll').checked||category===6;
const pickParts=v=>v.key==='027K'?caps:quickFrame(v.frames[0])?
  {arm:'握臂',shoe:'快拆卡座',pivot:'中央銷',clip:gen2(v.frames[0])?'雙肩鎖鍵':'防脫卡',...(v.shape==='圓球'?{ball:'球模 · 單片'}:{heartA:'愛心 A · 一點',heartB:'愛心 B · 兩點'})}:pieces;
const centerTitle=v=>v.key==='027K'?'Claude 卡口帽試印':v.shape==='圓球'?(gen2(v.key)?v.version.split(' · ')[0]+'圓球':byId(v.frames[0]).name):v.shape+' · '+v.version;
let category=0,focusModel='',focusKit='',capType='cap_nominal',queued=null;
function setupCenter(){
  const q=new URLSearchParams(location.search);
  const v=byKey(q.get('model')||q.get('frame'))||byKey('026M')||byKey('015L');
  focusModel=v.key;
  focusKit=q.get('kit')||v.export[0];
  if(!v.export.includes(focusKit)&&!Object.hasOwn(pickParts(v),focusKit))focusKit=v.export[0];
  if(v.key==='027K'&&focusKit==='cap_loose')capType=focusKit;
  if(historical(v))$('showAll').checked=true;
  const reset=()=>{focusModel=focusKit='';renderCenter();fixtures()};
  $('findModel').oninput=$('showAll').onchange=$('ownerFrame').onchange=reset;
  categories.forEach((label,i)=>{
    const b=card('filter28',label,i===0,()=>{category=i;reset()});
    b.dataset.cat=i;$('filters28').append(b);
  });
  $('unlock28').onclick=()=>{stepTo(2);if($('entryForm').hidden)$('entryAsk').click();$('entryCode').focus()};
  $('clear28').onclick=()=>{category=0;$('findModel').value=$('ownerFrame').value='';$('showAll').checked=false;reset()};
  choose(v.key,'all');
  downloadKind=v.export.includes(focusKit)?focusKit:v.export[0];
  stepTo(0);
  const requested=q.get('model');
  if(pages&&!byKey(requested)&&/^(026-heart|024-heart|fit-[0-5])$/.test(requested)&&!$('unlock28').hidden){
    requestedShape=requested;$('unlock28').click();
  }
}
function packageInfo(v,k){
  const id=v.frames[0],second=gen2(id),quick=quickFrame(id),large=['026M','026L'].includes(id);
  const owner=$('ownerFrame').value,heldWide=['026M','026L'].includes(owner);
  const short=['026S','024D'].includes(owner);
  const part=!v.export.includes(k),special=id==='027K',inPlace=owner===id;
  const seat=large?'長座':'短座',lock=second?'銷＋雙肩鎖鍵':'銷＋防脫卡';
  const kit={
    upgrade:[2,'中央銷＋雙肩鎖鍵','024D 握臂、卡座、半模'],
    reuse:large?[6,'長座×2、'+lock+'、半模×2','024D 握臂']:[4,'短座×2、'+lock,'024D 握臂及原半模'],
    fitted:[8,'握臂及'+(second?seat:'卡座')+'各二、'+lock+'、半模×2','無須舊件'],
    both:[13,'夾具、球與愛心各一對、座銷卡備品','無須舊件'],
    spares:[3,(second?seat:'卡座')+'、'+lock,'其餘完好件'],
    fixture:quick?[6,'握臂及'+(second?seat:'卡座')+'各二、'+lock,'同座半模']:[4,'握臂×2、'+lock,'同款半模'],
    molds:[2,v.shape+'半模一對','相容夾具全組'],
    standard6:[6,'兩臂、成對半模、'+lock,'無須舊件'],
    travel8:[8,'標準六件＋備銷、備卡','無須舊件'],
    test:[3,'銷、名義帽、寬鬆帽，安裝擇一帽','024D 兩臂、座及半模'],
    kit:[byId(id).metrics.qty,'研究夾具與成對半模','無須舊件']
  };
  const [qty,content,reuse]=part?[1,pickParts(v)[k],second&&['pivot','clip'].includes(k)?'限配 026 銷鍵，勿配舊卡':'其餘同規格零件']:kit[k];
  const fit=special?'僅 024D · 026 尚未驗證':k==='upgrade'?'024D 中央升級':k==='reuse'?'024D → '+id:large?'026M / L 長座':second?'026S 短座':id;
  let compat=inPlace?'可直接沿用':'不相容';
  if(special)compat=owner==='024D'?'需要更換中央機構':gen2(owner)?'尚未驗證':'不相容';
  if(second){
    if(k==='upgrade'||k==='reuse')compat=owner==='024D'?(k==='upgrade'?'需要更換中央機構':'需要更換卡座'):'不相容';
    else if(owner==='024D'&&['pivot','clip'].includes(k))compat='需要更換中央機構';
    else if(k==='arm'&&(short||heldWide))compat='可直接沿用';
    else if(['molds','ball','heartA','heartB'].includes(k)&&(short||heldWide))compat=heldWide===large?'可直接沿用':'需要更換卡座';
    else if(large&&heldWide)compat='可直接沿用';
    else if(owner==='024D'&&['fixture','fitted'].includes(k))compat='需要更換卡座';
  }
  if(id==='024D'&&owner==='026S'&&['molds','arm','ball','heartA','heartB'].includes(k))compat='可直接沿用';
  const label=part?content+' STL':k==='upgrade'?'中央升級 · 雙肩鎖鍵':groupName[k];
  const status=id==='026L'?'研究限定 · 握力估 63 N，暫不推薦':special?'獨立試印 · 尚未實測':id==='024D'?'舊卡易退，建議改印中央組':v.engineering+(v.shape==='愛心'?' · 可能黏雪':'');
  const tag=['upgrade','reuse','test'].includes(k)?4:['molds','cupA','cupB','ball','heartA','heartB'].includes(k)?3:part||k==='spares'?5:2;
  return {k,label,part,tag,qty,content,reuse,fit,compat,status};
}
function startPick(v,k,save=false){
  queued=null;focusModel=v.key;focusKit=k;
  if(k==='cap_loose'||k==='cap_nominal')capType=k;
  const cap=v.key==='027K'&&result?.shownCap!==capType;
  if(custom||v!==variant||cap||birdPair||quadKey||comparing||!result)choose(v.key,'all');
  if(k)downloadKind=v.export.includes(k)?k:v.export[0];
  if(result)exportsPanel();
  const url=new URL(location.href);
  url.search='';url.searchParams.set('model',v.key);
  if(k)url.searchParams.set('kit',k);
  history.replaceState(null,'',url.pathname+url.search);
  for(const el of all('#hits28 article'))el.classList.toggle('selected',el.dataset.model===v.key);
  if(save){
    const act=()=>download(v.export.includes(k)?null:k);
    if(result)act();else{queued={turn:serial,act};toast('正在核對預覽與檔案…')}
  }
}
function renderCenter(){
  const term=$('findModel').value.trim().normalize('NFKC').toLowerCase(),owner=$('ownerFrame').value;
  const allVersions=$('showAll').checked||category===6;
  const locked=pages&&db.access&&!byKey('fit-0');
  $('unlock28').hidden=!locked;
  pressed('#filters28 button',b=>+b.dataset.cat===category);
  const hits=$('hits28');hits.replaceChildren();
  const rank=v=>v.key===focusModel?-2:recent.includes(v.key)?recent.indexOf(v.key):10;
  for(const v of [...db.variants].sort((a,b)=>rank(a)-rank(b))){
    const id=v.frames[0],archive=historical(v),has=!!v.export.length;
    if(!v.available||category===1&&!recent.includes(v.key)||category===6&&!archive)continue;
    if(archive&&!allVersions&&!(has&&term&&[id.toLowerCase(),v.key.toLowerCase(),...(id==='026L'?['80','ø80']:[])].some(t=>term.includes(t))))continue;
    const name=centerTitle(v),text=[id,v.key,v.version,v.shape,name,byId(id).name,quickFrame(id)?'快拆':'',id==='027K'?'024D 升級':'',v.shape==='圓球'&&!gen2(id)?'56':''].join(' ');
    const match=s=>term.split(/\s+/).every(t=>(text+' '+s).normalize('NFKC').toLowerCase().includes(t));
    let opts=[];
    if(has){
      const keys=[...v.export,...(id==='004'?[]:Object.keys(pickParts(v)))];
      opts=keys.map(k=>packageInfo(v,k)).filter(o=>
        (!owner||!['不相容','尚未驗證'].includes(o.compat))&&
        (category<2||category===6||category===o.tag)&&match([o.k,o.label,o.content,o.fit,o.tag===4?'升級':'',o.k==='upgrade'?'中央升級 防脫卡':o.k==='pivot'?'軸銷 中央銷':'',o.k==='clip'?'防脫卡':''].join(' ')));
      if(!opts.length)continue;
      const preferred=v.key===focusModel?focusKit:v.key==='026S'?'upgrade':owner==='024D'&&v.key==='026M'?'reuse':owner&&owner===id?'molds':null;
      const score=o=>term&&o.label.toLowerCase().includes(term)?-2:o.k===preferred?-1:0;
      opts.sort((a,b)=>score(a)-score(b));
    }else if(!match('')||owner&&owner!==id||category>1&&category!==6)continue;
    const box=document.createElement('article');box.dataset.model=v.key;box.classList.toggle('selected',v===variant&&!custom);
    const head=card('name28','',false,()=>startPick(v,sel.value));
    head.textContent=id+'  ·  '+name;
    const info=document.createElement('p'),row=document.createElement('div'),sel=document.createElement('select');
    row.className='row28';sel.setAttribute('aria-label',id+' 下載項目');
    const show=()=>{
      const o=opts[sel.selectedIndex];
      info.textContent=o?o.fit+' · '+(owner?o.compat+' · ':'')+o.status+'\n重印 '+o.qty+' 件｜'+o.content+'\n沿用｜'+o.reuse:
        appearance(v)+' · '+v.engineering+' · 僅預覽';
    };
    box.append(head,info);
    if(has){
      opts.forEach(o=>sel.add(new Option(o.label+' · '+o.qty+' 件',o.k)));
      sel.onchange=()=>{show();startPick(v,sel.value)};
      const button=card('btn-primary','下載',false,()=>startPick(v,sel.value,true));
      button.setAttribute('aria-label','下載 '+id+' '+name);
      row.append(sel,button);box.append(row);
    }
    show();hits.append(box);
  }
  $('count28').textContent=hits.children.length+' 款'+(owner?' · 適用 '+owner:'');
  if(!hits.children.length)hits.textContent=locked?'請調整篩選，或用私人書籤開啟其他造型與歷史版本。':'無符合結果。請清除篩選，或勾選顯示全部模型。';
  $('compat28').textContent=owner?owner==='024D'?'027K 與 026 銷鍵擇一。Ø70、Ø80 必須換長座，請選沿用舊臂升級。':gen2(owner)?'027K 尚未驗證。短座與長座半模不相容，M、L 共用長座。':'僅列原配組合，其他系列不相容。':'';
}

'use strict';
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)];
const defaults={length:68,grip:'normal',section:'standard',fit:'normal',size:56,split:0,rx:0,ry:0,rz:0,source:'ball'};
let cfg={...defaults,wall:3},file=null,custom=false,db,frame,variant,viewer,result;
let step=1,mode='all',anim=0,serial=0,downloadKind,timer,controller,debounce;
const tones={'外觀核准':'ok','工程待驗':'warn','工程通過':'ok','待修正':'warn','首次列印候選':'ok','外觀待審':'purple','工程候選':'warn','歷史研究':'muted','歷史退件':'muted'};
const gen2=id=>/^026[SML]$/.test(id);
const groupName={test:'027K 獨立試印',upgrade:'只換中央銷鍵',reuse:'沿用舊臂升級',both:'雙模全套含備品',fitted:'所選造型八件套',spares:'維修備品',travel8:'旅行八件套',standard6:'標準六件套',fixture:'僅夾具與扣件',molds:'僅成對半模',kit:'完整研究套件'};
const quickFrame=id=>gen2(id)||['022Q','023D','024D'].includes(id);
const byId=id=>db.frames.find(f=>f.id===id);
const byKey=k=>db.variants.find(v=>v.key===k);
const family=()=>variant.shape;
const label=()=>custom?(cfg.source==='stl'?'自訂 STL':'參數圓球'):(family()==='圓球'?(gen2(frame.id)?variant.version:'標準球模 Ø56'):family()+' · '+variant.version);
function toast(msg){
  clearTimeout(timer);$('toast').textContent=msg;$('toast').classList.add('show');
  timer=setTimeout(()=>$('toast').classList.remove('show'),3400);
}
function hint(msg=''){
  $('notice').textContent=msg;$('notice').hidden=!msg;
}
function pressed(q,fn){
  for(const b of all(q)){
    const active=fn(b);
    b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
  }
}
function card(name,content,selected,click){
  const b=document.createElement('button');
  b.className=name+(selected?' selected':'');b.innerHTML=content;
  b.setAttribute('aria-pressed',String(selected));b.onclick=click;return b;
}
function badge(s){return '<span class="badge '+(tones[s]||'muted')+'">'+s+'</span>'}
function chooseFrame(id){
  if(frame?.id===id&&!custom&&variant.key===id)return;
  const key=variant?.frames.includes(id)&&!custom?variant.key:id;
  if(variant?.shape!=='圓球'&&key===id)toast('已切換至 '+id+' 原配'+(id==='007'?'軸件':'球模'));
  choose(key);
}
function fixtures(){
  const frames=db.frames.filter(f=>visibleVersion(byKey(f.id)));
  $('count').textContent=frames.length+' 筆';
  $('fixtureList').replaceChildren(...frames.map(f=>{
    const m=f.metrics;
    const el=card('choice-card',`<div class="choice-head"><span class="choice-name"><small>${f.id}</small>${f.name}</span>${badge(f.stage)}</div>
    <div class="choice-meta">${m.qty} 件 · ${quickFrame(f.id)?'約 ':''}${m.grams.toFixed(2)} g · ${f.id==='027K'?'含兩款帽':f.id==='007'?'單件':m.box_mm[0].toFixed(1)+' mm 長 · 球模基準'}</div>
    <div class="pros-cons"><div><b class="dot-pro">＋</b>${f.id==='015L'?'單銷單卡，旅行套另備一銷一卡':f.pro}</div>
    <div><b class="dot-con">△</b>${f.id==='015L'?'重偏載可能鬆口，請勿夾硬冰':f.con}</div></div>`,f.id===frame.id,()=>chooseFrame(f.id));
    el.dataset.frame=f.id;return el;
  }));
  $('compatBox').textContent=frame.id==='007'?'單件研究，沒有配套模具。':pages?frame.id+' 僅配已登錄的半模。切換造型時會一併切換至原配夾具。只有標示首印候選或研究試印的版本可下載。':frame.id+' 僅顯示已登錄的成對組合。選擇其他造型時會一併切換至原配夾具。工程已驗證 '+db.engineering_verified.length+' 款。';
}
let votes={},comparing=false,quadKey='',birdPair=false;
function appearance(v){
  if(v.po020)return v.po020;
  if(v.po019)return v.po019;
  if(v.po018)return v.po018;
  if(v.shape==='圓球')return '外觀核准';
  const po=votes[v.key]?.vote;
  return po==='yes'?'外觀核准':po==='no'?'外觀退件':v.key==='007'?'':v.appearance;
}
function pair(){
  const base=variant.base||variant.key;
  return [byKey(base),byKey('thin-'+base)];
}
function wallPanel(){
  const panel=$('wallInfo'),[a,b]=pair();
  panel.hidden=!a.wall.snow_mm;
  panel.replaceChildren();
  if(panel.hidden)return;
  const x=a.wall,y=b?.wall;
  const title=document.createElement('strong');
  title.textContent=family()+' · '+a.version;
  panel.append(title);
  if(b){
    const tabs=document.createElement('div');tabs.className='seg';
    for(const [id,label,option] of [['old','原版',a],['thin','薄壁',b],['compare',comparing?'結束並排':'同視角並排']]){
      const el=card('',label,false,()=>{
        if(option)choose(option.key);
        else{comparing=!comparing;if(comparing)mode='cut';wallPanel();reviewPanel();schedule()}
      });
      el.id=id;el.disabled=!option&&!b.available||option&&!option.available;
      el.classList.toggle('active',comparing?!option:option===variant);
      el.setAttribute('aria-pressed',String(el.classList.contains('active')));
      tabs.append(el);
    }
    panel.append(tabs);
  }
  const line=msg=>{const p=document.createElement('div');p.textContent=msg;panel.append(p)};
  const stat=(label,fn,unit)=>line(label+' '+fn(x)+(y?' → '+fn(y):'')+' '+unit);
  const dims=d=>d.map(i=>+i.toFixed(2)).join(' × ');
  stat('壁厚中位數',o=>o.normal_mm[2].toFixed(2),'mm');
  stat('雙模實心等效',o=>o.solid_g,'g');
  if(y){
    const save=(1-y.solid_g/x.solid_g)*100,gain=(y.snow_ml/x.snow_ml-1)*100;
    line('材料體積 −'+save.toFixed(1)+'%　雪體體積 +'+gain.toFixed(1)+'%');
    line('薄壁最小間距 '+y.min_gap_mm+' mm（排氣口除外）');
  }
  line('雪體 '+dims(x.snow_mm)+' mm');
  if(y)line('放大後 '+dims(y.snow_mm)+' mm');
  line('合模外框 '+dims(x.outer_mm)+' mm');
  if(y)line('薄壁外框 '+dims(y.outer_mm)+' mm');
  if(variant.series==='draft')line('早期投影網格有稜紋。可按「面」檢視原始三角面光照。');
  line('PETG 1.27 g/cm³，等效值非切片耗材。');
  if(x.slice_g)line('原版既有切片估重 '+x.slice_g+' g');
}
function versions(){
  const list=db.variants.filter(v=>v.shape===family()&&visibleVersion(v));
  const jump=$('jump');
  jump.replaceChildren(...list.map(v=>{
    const opt=new Option(v.frames[0]+' · '+v.version+(pages?(v.export.length?' · 可下載':' · 預覽'):'')+(v.available?'':'（檔案缺失）'),v.key);
    opt.disabled=!v.available;return opt;
  }));
  jump.value=variant.key;jump.disabled=list.length<2;
  jump.onchange=()=>choose(jump.value);
  $('variantCount').textContent=list.length+' 版';
  $('versions').replaceChildren(...list.map(v=>{
    const fx=byId(v.frames[0]),look=appearance(v);
    const title=family()==='圓球'?fx.name:v.version;
    const el=card('choice-card',`<div class="choice-head"><span class="choice-name">${title}</span>${badge(v.available?(look||v.engineering):'檔案缺失')}</div>
      <div class="choice-meta">${fx.id} · ${family()==='圓球'?fx.pro:v.engineering+(v.series==='010'?' · SNOW-010':'')}${look&&look!==v.appearance?' · 原紀錄 '+v.appearance:''}</div>`,v===variant,()=>choose(v.key));
    el.dataset.key=v.key;el.disabled=!v.available;return el;
  }));
  studyPanel();wallPanel();reviewPanel();
}
function gallery(){
  const shapes=['圓球','小鴨','小熊','愛心','雪鳥','Ultra Ball','便便'].filter(name=>db.variants.some(v=>v.shape===name&&visibleVersion(v)));
  const tiles=shapes.map(name=>{
    const list=db.variants.filter(v=>v.shape===name&&visibleVersion(v));
    const v=list.find(x=>x.available&&x===variant)||(gen2(frame.id)&&name==='愛心'&&byKey('026-heart'))||(quickFrame(frame.id)&&list.find(x=>x.available&&x.frames.includes(frame.id)))||list.find(x=>x.available&&x.series==='fit')||list.find(x=>x.available&&x.series==='direct')||list.find(x=>x.available&&x.frames.includes(frame.id))||list.find(x=>x.available);
    const b=card('mold-tile',`${v?'<img loading="lazy" alt="" src="'+thumbnail(name,v)+'">':''}<strong>${name==='圓球'?(byId('026M')?'圓球系列':'標準圓球 Ø56'):name}</strong><small>${list.length} 版</small>`,family()===name,()=>choose(v.key));
    b.dataset.shape=name;b.disabled=!v;return b;
  });
  if(pages)appendPersonalShapes(tiles);
  $('tiles').replaceChildren(...tiles);
  versions();
}
function status(){
  const look=custom?'':appearance(variant);
  const title=!result?'讀取中':frame.id==='024D'?'實印回報 · 易脫卡':frame.id==='026L'?'研究限定 · 握力偏高':frame.id==='023D'?'解鎖干涉 · 研究參考':quickFrame(frame.id)?'工程試印 · 未實印':pages&&variant.key==='015L'?'首次列印候選':pages&&!variant.export.length?variant.engineering+' · 僅預覽':!result.ok?'幾何需調整':custom?'幾何檢查通過':birdPair?'雪鳥 · 同比例比較':variant.series==='fit'?look+' · '+variant.engineering:quadKey?'四版保真比較':variant.series==='direct'?(mode==='original'?'原始檔 · 僅檢視':'旋轉受阻 · 僅預覽'):comparing?'原版與薄壁比較':look||variant.engineering;
  const tone=!result?'muted':pages&&variant.series==='fit'?'warn':!result.ok?'warn':tones[title]||'muted';
  $('statusText').textContent=(variant.series==='direct'&&(quadKey||mode==='original')?'':frame.id+' · ')+title;
  $('statusText').parentElement.className='float-card status-chip '+tone;
  $('metaTitle').textContent=quadKey||birdPair?family()+' · 同比例比較':variant.series==='direct'&&mode==='original'?family()+' · 原始 3MF':frame.id+' '+frame.name+(frame.id==='007'?'':' × '+label());
  $('footLabel').textContent=frame.id+' · '+(frame.id==='007'?'單件研究':label());
}
function stepTo(n){
  step=n;pressed('[data-step]',b=>+b.dataset.step===n);
  for(const i of [0,1,2,3])$('step-'+i).hidden=n!==i;
  $('btnNextStep').textContent=n===3?'回到夾具':'下一步 →';
  const panel=document.querySelector('.panel-scroll');
  panel.classList.toggle('center28',n===0);
  if(n===0){finishQuick();renderCenter()}
  panel.scrollTop=0;
  if(n===1){fixtures();const b=$('fixtureList').querySelector('.selected');if(b)panel.scrollTop=b.offsetTop-$('fixtureList').offsetTop}
  if(n===2&&!custom)gallery();
  if(n===3)exportsPanel();
  if(quickFrame(frame.id)){if(n===3)finishQuick();panel.scrollTop=0}
}
function reflect(){
  reflectInputs();
  fixtures();if(step===2&&!custom)gallery();status();
}
function choose(key,desired=null,quad='',birds=false){
  birdPair=birds;
  quadKey=quad;if(desired)mode=desired;
  comparing=false;
  const next=byKey(key);
  if(frame&&next.frames[0]!==frame.id&&step===2)toast('已連同模具切換至原配 '+next.frames[0]+' '+byId(next.frames[0]).name);
  custom=false;variant=next;frame=byId(next.frames[0]);
  reflect();schedule();
}
function stop(){
  cancelAnimationFrame(anim);anim=0;$('btnPlay').textContent='▶';$('btnPlay').title='播放開合';
}
function angle(a){
  $('rngAngle').value=a;const v=+$('rngAngle').value;
  $('valAngle').textContent=v+'°';viewer.angle(v);
}
function view(m){
  finishQuick();
  stop();mode=m;pressed('[data-mode]',b=>b.dataset.mode===m);
  $('motionBar').hidden=['snow','original'].includes(m)||!result||frame.id==='007';
  $('metaHint').textContent=m==='original'?'適配前輪廓 · 僅供比對':m==='snow'?'深藍線為分模位置 · 雙擊重設視角':'拖曳旋轉 · 右鍵平移 · 滾輪縮放';
  const labels=m==='original'?[['#86adc3',family()==='雪鳥'?'裁切後的雪鳥原型':'原腔推定雪體']]:m==='snow'?(result&&!result.ok?[['#fc8524','倒扣'],['#eb4655','旋轉受阻'],['#9667de','薄壁'],['#9a791c','取出餘量']]:[['#175476','分模線']]):
    m==='cups'?[['#35b7bd',variant.series==='fit'?'半模 A、B 各一':'半模 ×2']]:frame.id==='007'?[['#eda836','中空卡口軸']]:
    [['#226789','握臂 ×2'],...(result?.ok?[['#36babe',variant.series==='fit'?'半模 A、B 各一':'半模 ×2']]:[]),['#efa633','軸銷'],['#ff7056',gen2(frame.id)?'雙肩鎖鍵':frame.id==='015L'?'陡斜面卡':'防脫卡']];
  if(quickFrame(frame.id)&&['all','explode','cut'].includes(m))labels.splice(1,0,['#526da3','滑軌座 ×2']);
  $('partLegend').innerHTML=labels.map(([c,l])=>'<span><i style="background:'+c+'"></i>'+l+'</span>').join('');
  $('shade').hidden=/-[AB]$/.test(quadKey)||!['snow','original'].includes(m);
  if(birdPair){$('partLegend').textContent='左 · 全身原版　右 · 等比放大修正版';$('metaHint').textContent='拖曳同步旋轉 · 滾輪同步縮放'}
  if(m==='cut')angle(0);
  if(frame.id==='027K'){$('motionBar').hidden=true;$('partLegend').textContent='中央銷 ＋ '+caps[capType]+' · 024D 專用'}
  viewer.mode(m);
  if(!custom&&variant.series==='direct'){
    $('btnGuide').disabled=!!quadKey||m==='original';
    if(m==='original'){
      $('metaHint').textContent=variant.native;
      $('partLegend').textContent='3MF · 原始列印盤配置';
    }
    if(step===2){studyPanel();reviewPanel()}
    status();
  }
}
function schedule(delay=0){
  finishQuick();$('quickTools').hidden=true;
  const turn=++serial;
  $('abLabels').hidden=true;$('quadLabels').hidden=true;
  controller?.abort();controller=new AbortController();
  if(result&&!result.ok){clearTimeout(timer);$('toast').classList.remove('show')}
  clearTimeout(debounce);stop();result=null;downloadKind=null;
  $('btnGuide').disabled=true;$('download').disabled=true;
  $('metrics')?.replaceChildren();$('motionBar').hidden=true;
  for(const b of all('[data-mode]'))b.disabled=true;
  $('viewport').style.visibility='hidden';$('partLegend').hidden=true;
  status();if(step===3)exportsPanel();
  function fail(msg){hint(msg);$('statusText').textContent=frame.id+' · 待輸入';$('btnGuide').disabled=true}
  if(custom&&!$('controls').checkValidity())return fail('請檢查參數範圍。');
  if(custom&&cfg.source==='stl'&&!file)return fail('請選取 STL 檔案以開始幾何檢查。');
  hint(custom?'正在檢查網格與開合路徑…':'正在載入工程模型…');
  debounce=setTimeout(async()=>{
    try{
      const {data,comparison}=await loadSelection(controller.signal);
      if(turn!==serial)return;
      const closeUp=/-[AB]$/.test(quadKey);
      if(frame.id==='027K'){data.shownCap=capType;if(capType==='cap_loose')data.models.clip=data.loose}
      viewer.load(data.models,frame.id,comparison,closeUp,birdPair?[0,0,0,10]:data.plane);
      $('abLabels').hidden=!comparing&&!birdPair;
      $('abLabels').firstElementChild.textContent=birdPair?'018 · 原始全身':'原版';
      $('abLabels').lastElementChild.textContent=birdPair?'019 · 局修 ×1.481':'薄壁候選';
      $('quadLabels').hidden=!quadKey;
      $('quadLabels').firstElementChild.textContent=closeUp?'3MF · 原半模 '+quadKey.slice(-1):family()==='雪鳥'?'3MF · 完整雪鳥':'3MF · 原腔';
      $('quadLabels').lastElementChild.textContent=family()==='雪鳥'?'018 · 全身直挖':'018 · 原件直取';
      result=data;$('viewport').style.visibility='';$('partLegend').hidden=false;
      $('rngAngle').max=result.maxAngle;angle(Math.min(+$('rngAngle').value,result.maxAngle));
      for(const b of all('[data-mode]')){
        const m=b.dataset.mode;
        if(m==='original'){
          b.hidden=comparing||!data.models.original;
          b.textContent=variant.series==='direct'?'3MF 原檔':'適配前';
        }
        b.disabled=frame.id==='027K'?!['all','explode'].includes(m):quadKey||birdPair?m!=='snow':['snow','original'].includes(m)?b.hidden||!data.models[m]:m!=='all'&&(!data.ok||frame.id==='007');
      }
      const desired=!data.ok&&data.models.snow?'snow':mode;
      view(document.querySelector('[data-mode="'+desired+'"]').disabled?(desired==='original'&&data.models.snow?'snow':'all'):desired);
      $('btnGuide').disabled=birdPair||!!quadKey||variant.series==='direct'&&mode==='original';hint();status();measurements();exportsPanel();
      if(quickFrame(frame.id))showQuick();
      if(frame.id==='023D')$('btnGuide').disabled=true;
      if(queued?.turn===turn){const job=queued;queued=null;job.act()}
      if(!data.ok)toast(data.errors[0]);
    }catch(e){if(turn===serial){result=null;fail(e.message)}}
  },delay);
}
const pieces={arm:'握臂',cupA:'半模 A · 卡側',cupB:'半模 B · 銷帽側',pivot:'中央軸銷',clip:'防脫卡'};
const shapeCodes=['duck','bear','heart','bird','ultra-ball','poop'];
let pending=null;
function exportsPanel(){
  const quick=gen2(frame.id)||['022Q','024D'].includes(frame.id);
  const fit=variant.series==='fit',stock=variant.key==='015L',study=!pages&&frame.id==='004';
  const choices=!result||birdPair?[]:study&&!result.ok?['fixture']:variant.export;
  if(!choices.includes(downloadKind))downloadKind=choices[0];
  $('exportTitle').textContent=$('metaTitle').textContent;
  $('exportState').textContent=!result?'尚未就緒':frame.id==='027K'?'024D 獨立試印':frame.id==='026L'?'研究限定':pages&&!choices.length?'僅供預覽':birdPair?'比較中':quick?'快拆試印':stock?'首印推薦':fit?'研究試印':study?'僅供研究':'僅供預覽';
  const details={test:'024D 專用 · 中央銷、名義帽及寬鬆帽。附原始測試單與圖解。',travel8:'標準六件，另附備用軸銷、防脫卡各一',
    standard6:'握臂兩支、A／B 半模各一、軸銷與卡各一',
    fixture:'握臂兩支、軸銷與卡各一，不含模具',
    molds:family()+' · A、B 半模各一，不含握臂及扣件',
    kit:'004 握臂、扣件與本次生成的成對半模'};
  if(quick)Object.assign(details,{both:'六件夾具、圓球與愛心各兩片、另備座銷卡各一，共 13 件',
    fitted:'六件夾具與'+family()+'專用半模兩片，不含備品',fixture:'握臂與滑軌座各兩件、軸銷與防脫卡各一',
    molds:family()+'兩片，僅適用 '+frame.id,spares:'備用滑軌座、軸銷、防脫卡各一'});
  if(gen2(frame.id))Object.assign(details,{
    upgrade:'2 件 · 只換新銷及鎖鍵，沿用 024D 原座、臂、球或心',
    reuse:frame.id==='026S'?'4 件 · 換短座一對與銷鍵，保留原臂、原半模':'6 件 · 換長座一對、銷鍵與所選兩片大球模',
    molds:label()+' · '+(frame.id==='026S'?'原 024D 及 026 短座':'026 M / L 雙紋長座')+'專用',
    fixture:'兩臂、兩座、橫窗銷與雙肩鍵，共 6 件',spares:'同規格座、橫窗銷及雙肩鍵各一'});
  if(study){details.fixture='004 握臂與對應扣件，不含半模';details.molds='004 生成的兩片半模'}
  $('kits').replaceChildren(...choices.map(k=>{
    const b=card('kit-card','<h4>'+groupName[k]+(k==='travel8'?badge('含備品'):'')+'</h4><p></p>',k===downloadKind,()=>{downloadKind=k;exportsPanel()});
    b.querySelector('p').textContent=details[k];
    b.dataset.kit=k;return b;
  }));
  $('exportInfo').classList.toggle('trial',fit||quick);
  $('exportInfo').textContent=!result?'請先完成模型載入或參數檢查。':birdPair?'請回模具圖庫選擇「019 · 015L 適配」再下載修正版。':
    pages&&!choices.length?'此版本只供預覽，請選有下載標示的 015L 版本。':
    frame.id==='027K'?'只適用 024D。兩帽擇一，先用名義帽。未驗證 026 相容性。':
    frame.id==='026L'?'研究限定 · 估需握力 63 N，局部應力待驗，建議優先試 026M。':
    frame.id==='023D'?'倒鉤在旋轉模型中碰窗，保留原版比較。請選 026M 快拆試印套件。':
    frame.id==='024D'?'實印發現舊卡易滑脫。請改選 026S，下載「只換中央銷鍵」。':
    gen2(frame.id)?'新銷與鎖鍵成對使用。'+(frame.id==='026S'?'單紋短座配 Ø56 或 019 愛心。':'雙紋長座僅配 Ø70 或 Ø80，勿混用短座。')+'未實印，兩肩都須穿出。':
    quick&&result.sameCup?'024D 專用。私人書籤或開啟碼可解鎖愛心與雙模 13 件包。未實印，回扣後請輕拉確認。':
    quick?'僅限 '+frame.id+'。先印球模，回扣後輕拉確認。愛心初開可能黏雪，低溫彈性與手套操作待驗。':
    fit?'外觀核准 · 工程待驗。零件開合未見碰撞，初開單側雪體最大交疊 '+variant.blocked+' mm³，可能卡雪或損傷細節。遇阻請停止。未實印。':
    stock?'首次完整列印推薦候選，尚未實印。標準套約 106.37 g，旅行套約 115.37 g。兩套都只安裝六件。':
    study?(result.ok?'名義幾何檢查通過，僅供 004 研究。':'模型未通過檢查，只能取得 004 研究夾具。'):
    '此版本未登錄試印組合。請選擇 015L 原配圓球或有提供下載的 019 配對半模。';
  const busy=pending===result&&!!result;
  $('download').disabled=!choices.length||busy;
  $('download').textContent=busy?'檔案校驗中…':!choices.length?'未開放匯出':study?'匯出研究用 STL':(fit?'下載研究試印':'下載')+' · '+groupName[downloadKind]+' ZIP';
  $('singleParts').hidden=!(choices.length&&(stock||fit||quick||frame.id==='027K'));
  $('partButtons').replaceChildren();
  if(!$('singleParts').hidden)for(const [id,name] of Object.entries(pickParts(variant))){
    const b=document.createElement('button');
    b.dataset.part=id;b.textContent=name;b.disabled=busy;
    b.onclick=()=>frame.id==='027K'?startPick(variant,id,true):download(id);$('partButtons').append(b);
  }
}
async function download(part=null){
  const active=result,group=downloadKind,id=frame.id,v=variant;
  if(!active||active===pending||birdPair||!v.export.includes(group))return;
  const trial=v.series==='fit';
  const label=quickFrame(id)?(part||['molds','fitted'].includes(group)?v.shape==='圓球'?'ball':'heart':'kit'):trial?'019-'+shapeCodes[v.trial]+'-research':id==='004'?'research':'ball';
  pending=active;exportsPanel();
  try{
    const blob=await fetchDownload(part,group,id,v,active);
    if(active!==result||group!==downloadKind)return;
    if(!blob.size||blob.type!==(part?'model/stl':'application/zip'))throw Error('檔案格式異常，已停止下載。');
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download=id==='027K'?(part?'027K_'+part+'.stl':'027K.zip'):'SnowMold-'+id+'-'+label+'-'+(part||group)+(part?'.stl':'.zip');
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }catch(e){if(active===result)toast(e.message)}
  finally{if(pending===active)pending=null;if(active===result)exportsPanel()}
}

function guide(){
  if(!result)return;
  const k=frame.id,root=$('guideBody');
  $('guideTitle').textContent=k+' · '+frame.name+' / '+label();
  root.replaceChildren();
  const note=document.createElement('p');root.append(note);
  note.textContent=variant.series==='fit'?'019 研究試印，工程待驗。禁止混用原配球模。A 在防脫卡端，B 在銷帽端，對齊凸榫後順穿四孔。開合遇阻請停止，勿硬扳。':variant.key==='015L'?'首次列印候選。旅行套備銷與備卡各一，僅安裝六件。銷須順穿四孔，推卡後輕拉，換模在平面或袋內操作。':
    (variant.series==='direct'?'018 旋轉時會碰到雪體，禁止當作列印套件。':'僅供研究，未放行列印。')+(variant.series?'圖解沿用 '+frame.id+' 球形夾具，造型請以目前 3D 預覽為準。':'')+frame.con+'。';
  if(gen2(k)||k==='022Q'||k==='024D'){
    note.textContent='試印候選 · PETG 0.20 mm，支撐關閉。握臂凸榫朝上、滑軌座尾片朝上、模口朝上，4 牆 22% Gyroid。銷帽朝下、卡雙紋朝上，6 牆 100%。請留意 11.8 mm 尾橋及 5 mm 背槽。';
    if(k==='024D')note.textContent='舊卡實印易退，建議改用 026 銷鍵。短滑快拆 · PETG 0.20 mm，支撐關閉。握臂凸榫朝上、座外平面貼床、模口朝上，4 牆 22% Gyroid。銷帽朝下、卡雙紋朝上，6 牆 100%。注意座窗約 6 mm 及背槽短橋。';
    if(gen2(k))note.textContent='026 · PETG 0.20 mm，關支撐。橫窗銷大帽貼床、鎖鍵平放箭頭朝上，6 牆實心。握臂凸榫朝上、卡座大平面貼床、模口朝上，4 牆 22% Gyroid。檢查銷窗 6.1 mm 短橋。';
    for(const [key,title] of [[k,'初次組裝'],[k.slice(0,3)+'-swap','日常快拆'],...(gen2(k)?[['026-lock','銷鍵維修'],['026-scale','等比例比較']]:[])]){
      const img=new Image();img.alt=title;img.src=pages?imageSource(key===k?variant.guide:key==='026-lock'?variant.lockGuide:key==='026-scale'?variant.scaleGuide:variant.swapGuide):'/guide/'+key;root.append(img);
    }
  }else if(!pages&&k==='004'){
    if(!result.ok){note.textContent+='模具未完成，請先修正幾何。'}
    else{
      const doc=document.createElement('iframe');doc.setAttribute('sandbox','');doc.srcdoc=result.guide;doc.title='004 組裝指南';root.append(doc);
    }
  }else if(pages?variant.guide:frame.guide){
    if(k==='027K')note.textContent='僅限 024D。先拆兩模，從下方插銷，兩臂反向擠到底再落帽。先用名義帽，拆卸過緊才改寬鬆帽。PETG 0.20 mm，6 牆實心、無支撐，銷加 5 mm brim。完整測試單見 ZIP。';
    if(k==='015L'||k==='013L'){
      const t=document.createElement('div');t.className='table-wrap';
      t.innerHTML='<p>PETG · 噴嘴 0.4 mm · 層高 0.20 mm · 支撐關閉 · 頂底各五層</p><table><tr><th>零件</th><th>方向</th><th>牆圈</th><th>填充</th></tr>'+
        [['握臂 ×2','平放，凸榫朝上'],[variant.series==='fit'?'半模 A、B 各一':'半模 ×2','平背貼床，模口朝上'],['中央銷 ×1','大帽朝下，雪花端朝上'],['防脫卡 ×1','雙叉平放，雙紋朝上']].map(([name,dir],i)=>'<tr><td>'+name+'</td><td>'+dir+'</td><td>'+(i<2?'4':'6')+'</td><td>'+(i<2?'22% Gyroid':'100% 直線')+'</td></tr>').join('')+'</table>';
      root.append(t);
    }
    const img=new Image();img.alt=k+' 組裝參考圖';img.src=guideUrl(variant,k);root.append(img);
  }else if(pages)note.textContent+='此版本僅供結構比較。組裝圖與列印建議請切換至 015L 對應版本。';
  else note.textContent+=k==='007'?'本項僅有卡口軸。':'卡口軸沿中央孔裝入，拆卸須先卸雙杯。請使用爆炸圖檢視相對位置。';
  $('guideModal').showModal();root.scrollTop=0;
}
async function init(){
  if(offline()){$('offline').hidden=false;return}
  viewer=createViewer($('viewport'));
  await openCatalogue();
  for(const b of all('[data-step]'))b.onclick=()=>stepTo(+b.dataset.step);
  for(const b of all('[data-mode]'))b.onclick=()=>view(b.dataset.mode);
  for(const b of all('[data-view]'))b.onclick=()=>viewer.reset(b.dataset.view);
  $('btnNextStep').onclick=()=>stepTo(step===3?1:step+1);
  $('btnQuickExport').onclick=()=>stepTo(3);
  $('download').onclick=()=>download();
  $('btnGuide').onclick=guide;$('closeGuide').onclick=()=>$('guideModal').close();
  $('zoomIn').onclick=()=>viewer.scale(1.2);$('zoomOut').onclick=()=>viewer.scale(1/1.2);
  $('resetCam').onclick=()=>viewer.reset();
  $('shade').onclick=()=>{
    const flat=$('shade').textContent==='面';
    viewer.smooth(!flat);$('shade').textContent=flat?'柔':'面';
    $('shade').title=flat?'切回平滑光照':'顯示原始三角面光照';
    toast(flat?'原始三角面光照，幾何不變':'平滑光照，幾何不變');
  };
  $('rngAngle').oninput=e=>{stop();angle(e.target.value)};
  $('btnClose').onclick=()=>{stop();angle(0)};$('btnOpen').onclick=()=>{stop();angle(result.maxAngle)};
  $('btnPlay').onclick=()=>{
    if(anim)return stop();
    const half=result.maxAngle/2,start=performance.now()-Math.acos(1-$('rngAngle').value/half)*820;
    $('btnPlay').textContent='Ⅱ';$('btnPlay').title='暫停';
    function tick(t){angle(half*(1-Math.cos((t-start)/820)));anim=requestAnimationFrame(tick)}
    anim=requestAnimationFrame(tick);
  };
  setupCenter();
}
let quickRun=0,quickView='',quickMode;
function finishQuick(){
  if(!quickView)return;
  cancelAnimationFrame(quickRun);quickView='';
  $('abLabels').hidden=true;$('quickMotion').hidden=true;
  $('service26').textContent='維修退鍵';$('assembly26').textContent='組裝動畫';$('quickCompare').textContent='等比例比較';$('quickSwap').textContent='換模動畫';
  if(!result)return;
  viewer.load(result.models,frame.id,null,false,result.plane);
  view(quickMode);angle(+$('rngAngle').value);status();
}
function showQuick(){
  const m=result.metrics,id=frame.id;
  $('tools26').hidden=!gen2(id);
  document.querySelector('[data-size="026-heart"]').hidden=!byKey('026-heart');
  pressed('#tools26 [data-size]',b=>b.dataset.size===variant.key);
  $('quickTitle').textContent=gen2(id)?'雙肩快拆 · '+variant.version.split(' · ')[0]:id==='024D'?'短滑初代 · 舊卡易退':id==='023D'?'短滑原型 · 僅比較':'長軌快拆 · 試印';
  $('quickSwap').hidden=id==='023D';
  $('compareTarget').replaceChildren(...['024D','022Q','023D','015L',...(gen2(id)?(family()==='圓球'?['026M','026L','026S']:[]):[])]
    .filter(k=>k!==id&&byId(k)&&(k!=='023D'||family()==='圓球'))
    .map(k=>new Option(k+' · '+byId(k).name,k)));
  if(id==='022Q')$('compareTarget').value='015L';
  const describe=()=>{
    const k=$('compareTarget').value,o=byId(k).metrics;
    $('quickOld').textContent=k+' · 球模 '+o.qty+' 件，同法估 '+(k==='015L'?96.17:o.grams)+' g，'+o.box_mm.map(n=>+n.toFixed(1)).join(' × ')+' mm。';
  };
  $('compareTarget').onchange=()=>{finishQuick();describe()};
  describe();
  $('quickTools').hidden=false;
  if(step!==0)document.querySelector('.panel-scroll').scrollTop=0;
  $('quickInfo').textContent=id+' · '+family()+'  '+m.qty+' 件，估 '+m.grams+' g，閉合 '+m.box_mm.join(' × ')+' mm。夾具 '+m.fixture_g+' g，半模一對 '+m.molds_g+' g。';
  if(gen2(id)){
    $('quickRisk').textContent=(id==='026L'?'研究限定，握力估 63 N。':'')+(id==='026S'?'單紋短座 · 沿用 024D 半模':'雙紋長座 · 限 M / L，勿混短座')+'。雙肩均穿出，換模後確認尾片回平、試拉。'+(m.peak?'愛心初開可能黏雪。':'')+'尚未實印。';
    return;
  }
  $('quickRisk').textContent=id==='023D'?'解鎖時倒鉤可能碰到窗側。僅供檢視，不提供列印套件。':(id==='024D'?'滑 8.5 mm，半插也可能被托住。回扣後務必輕拉確認。':'長軌免退銷。')+(m.peak?'愛心初開局部交疊 '+m.peak+' mm³，可能黏雪。':'滑軌結冰請先解凍。');
}
function quickStart(kind){
  const same=quickView===kind;
  finishQuick();
  if(same||!result)return false;
  quickMode=mode;view('all');quickView=kind;
  return true;
}
async function quickCompare(){
  if(!quickStart('compare'))return;
  const active=result;
  try{
    const ref=$('compareTarget').value;
    const key=family()==='圓球'?ref:({'015L':'fit-2','022Q':'022-heart','024D':'024-heart'})[ref];
    const other=await loadComparison(ref,key);
    if(result!==active||quickView!=='compare'||ref!==$('compareTarget').value)return;
    viewer.load(result.models,frame.id,[other.models,result.models]);
    $('abLabels').hidden=false;
    $('abLabels').firstElementChild.textContent=ref+' · '+family();
    $('abLabels').lastElementChild.textContent=frame.id+' · '+family();
    $('quickCompare').textContent='結束比較';
    $('metaHint').textContent='同步旋轉與開合 · 共用比例尺';
  }catch(e){if(result===active){finishQuick();toast(e.message)}}
}
function quickSwap(build=false,service=false){
  if(!result?.inspection||!quickStart(service?'service':build?'build':'swap'))return;
  stop();$('motionBar').hidden=true;
  $('quickMotion').hidden=false;$(service?'service26':build?'assembly26':'quickSwap').textContent='離開動畫';$('swapToggle').textContent='暫停';
  $('partLegend').textContent='縱剖放大 · 橘色彈片與紫色座一體列印';
  $('metaHint').textContent=result.sameCup?'圓球拆裝示範':'示範替換，不變更匯出選擇';
  const size=frame.id,wide=gen2(size)&&size!=='026S';
  if(build){
    const {arm0,arm1,cup0,cup1,pivot}=result.models,{clip,shoe,gate}=result.assembly;
    viewer.load({arm0,arm1,cup0,cup1,pivot,clip,shoe0:shoe,shoe1:shoe,gate0:gate,gate1:gate},size);
    $('partLegend').textContent='雙肩鎖鍵 · 銷頂放大後可拖曳檢視兩個肩面';
  }else viewer.load(result.inspection,frame.id);
  let start=performance.now();
  function update(progress){
    const t=service ? .629-.469*progress : progress;
    const side=t<.5?1:-1,u=Math.min(1,t*2-(side<0?1:0));
    const ramp=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
    if(build){
      viewer.swap({build:true,t,service,side:1,stack:1-ramp(t/.16),pin:1-ramp((t-.16)/.18),
        key:1-ramp((t-.405)/.16),pinch:ramp((t-.35)/.055)-ramp((t-.565)/.055),
        pull:ramp((t-.63)/.08)-ramp((t-.925)/.07),rise:8.5*(1-ramp((t-.845)/.08))+58.5*(1-ramp((t-.71)/.08)),
        lift:6*(1-ramp((t-.79)/.055))});
      $('swapTime').value=Math.round(progress*1000);
      if(service){
        $('metaTitle').textContent='先卸模 · 托住四層，勿拉扯鎖鍵';
        $('swapStep').textContent=t>.565?'① 兩尖同時捏合':t>.405?'② 反推進窗，抽出寬尾':t>.34?'③ 收好鎖鍵':'④ 朝大帽側退出軸銷';
        return;
      }
      $('metaTitle').textContent=size+' · 初次組裝';
      $('swapStep').textContent=t<.16?'① 寬榫對窗，兩座在外':t<.34?'② 大帽在下，順穿四孔':t<.565?'③ 雙尖朝前，穿過橫窗':t<.63?'④ 兩肩張開，反推確認':t<.845?'⑤ 向外按住，四耳落入':t<.925?'⑥ 貼背滑到底':'⑦ 鬆開試拉';
      return;
    }
    const pull=ramp((u-.04)/.14)-ramp((u-.8)/.14);
    const distance=55*(ramp((u-.18)/.29)-ramp((u-.53)/.27));
    const short=gen2(size)||size==='024D';
    const phase=Math.min(u,1-u);
    const rise=8.5*ramp((phase-.18)/.10)+(gen2(size)?58.5:43.5)*ramp((phase-.36)/.12);
    const lift=6*ramp((phase-.28)/.08);
    viewer.swap({side,replace:u>=.5,pull,distance,rise,lift});
    $('swapTime').value=Math.round(t*1000);
    const action=short?(u<.18?'推到底，向外推寬片':u<.28?'沿銷滑出 8.5 mm':u<.50?'向夾口內提離，再拿開':u<.72?'四耳對準，按住落入':u<.82?'貼緊背板滑到底':'放手回扣，輕拉確認'):u<.18?'向外扳開橘色尾片':u<.5?'托住半模，沿軌滑出':u<.8?'對準寬窄邊，推到底':'放手回扣，輕拉確認';
    $('swapStep').textContent=(side>0?'① 卡側 · ':'② 銷帽側 · ')+action;
    $('metaTitle').textContent=(result.sameCup?'圓球 · 拆卸與裝回':wide?(size==='026M'?'Ø70 → Ø80':'Ø80 → Ø70'):family()+' → '+(family()==='圓球'?'愛心':'圓球'))+'　'+(side>0?'卡側':'銷帽側');
  }
  function tick(now){
    const t=Math.min(1,(now-start)/14400);update(t);
    if(t<1)quickRun=requestAnimationFrame(tick);
    else {quickRun=0;$('swapToggle').textContent='重播';$('swapStep').textContent='示範完成，拖曳時間軸重看'}
  }
  function pause(){
    cancelAnimationFrame(quickRun);quickRun=0;
    $('swapToggle').textContent=+$('swapTime').value===1000?'重播':'繼續';
  }
  $('swapTime').oninput=e=>{pause();update(e.target.value/1000)};
  $('swapToggle').onclick=()=>{
    if(quickRun)return pause();
    start=performance.now()-(+$('swapTime').value%1000)*14.4;
    $('swapToggle').textContent='暫停';quickRun=requestAnimationFrame(tick);
  };
  update(0);quickRun=requestAnimationFrame(tick);
}
function setupQuickTools(){
  document.querySelector('.panel-scroll').insertAdjacentHTML('afterbegin',`
    <section id="quickTools" hidden>
      <strong id="quickTitle">快拆旅行型</strong>
      <div id="tools26" hidden><div class="quickRow"><button class="btn-ghost" data-size="026S">S 56</button><button class="btn-ghost" data-size="026M">M 70</button><button class="btn-ghost" data-size="026L">L 80</button><button class="btn-ghost" data-size="026-heart">愛心</button></div>
        <div class="quickRow"><button class="btn-ghost" id="assembly26">組裝動畫</button><button class="btn-ghost" id="service26">維修退鍵</button></div></div>
      <label style="display:block;margin-top:6px">比較對象 <select id="compareTarget" style="max-width:73%" aria-label="比較對象"></select></label>
      <div class="quickRow"><button class="btn-primary" id="quickSwap">換模動畫</button><button class="btn-ghost" id="quickCompare">等比例比較</button></div>
      <div id="quickMotion" hidden><button class="btn-ghost" id="swapToggle">暫停</button> <strong id="swapStep"></strong><input type="range" id="swapTime" min="0" max="1000" aria-label="換模動畫進度"></div>
      <p id="quickInfo"></p><p id="quickOld"></p><p id="quickRisk"></p>
    </section>`);
  $('service26').onclick=()=>quickSwap(true,true);
  $('assembly26').onclick=()=>quickSwap(true);
  for(const b of all('[data-size]'))b.onclick=()=>choose(b.dataset.size,'all');
  $('quickSwap').onclick=()=>quickSwap();
  $('quickCompare').onclick=quickCompare;
}
// The shared workbench calls these edition-specific data adapters.
const pages=true;
const offline=()=>location.protocol==='file:';
const bootError=' 請重新整理並確認網站資源完整。';
const thumbnail=(name,v)=>imageSource((name==='圓球'?byKey('015L'):v).thumb);
const guideUrl=v=>imageSource(v.guide);
function reflectInputs(){
  if($('seriesSwitch'))pressed('#seriesSwitch button',b=>b.dataset.series===frame.id);
}
async function loadComparison(id,key){
  const v=byKey(key);
  if(!v?.frames.includes(id))throw Error('沒有相容的比較版本。');
  return JSON.parse(new TextDecoder().decode(await checkedAsset(v.model)));
}
function measurements(){}
function studyPanel(){}
function reviewPanel(){
  const v=variant,eligible=v.export.length>0;
  const issue=v.blocked!=null?'初開單側雪體最大交疊 '+v.blocked+' mm³，可能卡雪。':'';
  $('pairInfo').textContent=frame.id+' · '+(eligible?(frame.id==='024D'?'已實印 · 舊卡易退，建議更換 026 銷鍵':v.key==='015L'?'輕量簡化型 · 首印候選':v.engineering):'僅供預覽')+
    '。'+issue+(eligible?'請至「匯出」選擇套件或單件。':'此配對不提供 STL。');
}
async function openCatalogue(){
  const r=await fetch('./catalog.json',{cache:'no-cache'});
  if(!r.ok)throw Error('找不到模型清冊。');
  db=await r.json();
  setupQuickTools();
  if(byKey('024D')){
    const row=document.createElement('div');
    row.id='seriesSwitch';row.className='quickRow';
    for(const [id,name] of [['026M','026M 快拆'],['024D','024D 初代'],['015L','015L 輕量簡化']]){
      const b=document.createElement('button');b.className='btn-ghost';b.textContent=name;b.dataset.series=id;
      b.onclick=()=>choose(id!=='026M'&&family()==='愛心'&&byKey('024-heart')?(id==='024D'?'024-heart':'fit-2'):id,'all');
      row.append(b);
    }
    $('step-2').prepend(row);
  }
  await setupLibrary();
  await setupAccess();
}
async function hashBytes(bytes){
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}
async function checkedAsset(asset,signal){
  if(!asset||!/^(models|parts|kits)\/[a-f0-9]{20}\.(json|stl|zip)$/.test(asset.path))
    throw Error('此項目未登錄。');
  let bytes=asset.sealed?await unseal(asset.sealed,unlockKey,signal):personalFiles.get(asset)?.data;
  if(!bytes){
    const r=await fetch('./'+asset.path,{signal,redirect:'error'});
    if(!r.ok)throw Error('無法取得檔案，請重新整理。');
    bytes=await r.arrayBuffer();
  }
  const hex=await hashBytes(bytes);
  if(bytes.byteLength!==asset.bytes||hex!==asset.sha256)throw Error('內容與清冊不同，已停止載入。');
  return bytes;
}
async function loadSelection(signal){
  const v=variant;
  if(!v.frames.includes(frame.id))throw Error('夾具與半模不相容。');
  const bytes=await checkedAsset(v.model,signal);
  if(v.guide?.sealed&&!v.guide.localImage){
    const guide=await unseal(v.guide.sealed,unlockKey,signal);
    if(await hashBytes(guide)!==v.guide.sha256)throw Error('圖解校驗未通過。');
    signal.throwIfAborted();
    v.guide.localImage=URL.createObjectURL(new Blob([guide],{type:'image/png'}));
  }
  const data=JSON.parse(new TextDecoder().decode(bytes));
  if(v.key==='024D'||v.key==='026S'){
    const s=data.inspection;
    if(v.changeAsset){
      Object.assign(s,JSON.parse(new TextDecoder().decode(await checkedAsset(v.changeAsset,signal))));
    }else{
      data.sameCup=true;s.then0=s.now0;s.then1=s.now1;
    }
  }
  data.previewHash=v.model.sha256;
  return {data,comparison:null};
}
async function fetchDownload(part,group,id,v,active){
  const parts=Object.keys(pickParts(v));
  if(!(gen2(id)||['015L','024D','027K'].includes(id))||!v.frames.includes(id)||byKey(v.key)!==v||!v.export.includes(group)||
     active.previewHash!==v.model.sha256||(part&&!parts.includes(part)))throw Error('版本或夾具不符，無法下載。');
  const data=await checkedAsset(v.downloads?.[part||group]);
  return new Blob([data],{type:part?'model/stl':'application/zip'});
}
// Personal model data stays on the device. Verify the entire file before parsing any UI fields.
const libraryHash='adaecf6a0a64fd1d90797978af6fc7810f6eb891ca1ba05309dc6541f1b6d7d8';
let personalFiles=new Map();
const imageSource=a=>personalFiles.get(a)?.url||a.localImage||a.path;
async function rememberLibrary(action,bytes,id='library'){
  const conn=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('SnowMoldStudio-Personal-015L',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('files');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=req.onblocked=()=>reject(Error('無法使用此瀏覽器的儲存空間。'));
  });
  try{
    return await new Promise((resolve,reject)=>{
      const tx=conn.transaction('files',action==='get'?'readonly':'readwrite');
      const store=tx.objectStore('files');
      const req=action==='save'?store.put(bytes,id):action==='clear'?store.delete(id):store.get(id);
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(Error('儲存未完成。'));
    });
  }finally{conn.close()}
}
async function mountLibrary(bytes){
  if(bytes?.byteLength!==50924295||await hashBytes(bytes)!==libraryHash)
    throw Error('檔案不符或不完整，請選取原始的 015L 私人圖庫。');
  const start=12+new DataView(bytes).getUint32(8,true);
  const {variants,offsets}=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,12,start-12)));
  const files=new Map();
  for(const v of variants){
    if(byKey(v.key)||v.frames[0]!=='015L'||v.series!=='fit')throw Error('圖庫版本不相容。');
    for(const entry of [v.model,v.thumb,v.guide,...Object.values(v.downloads)]){
      const data=new Uint8Array(bytes,start+offsets[entry.path],entry.bytes);
      files.set(entry,{data});
    }
  }
  for(const v of variants)for(const img of [v.thumb,v.guide]){
    const file=files.get(img);
    file.url=URL.createObjectURL(new Blob([file.data],{type:'image/png'}));
  }
  personalFiles=files;
  db.variants.push(...variants);
}
async function setupLibrary(){
  if(!supportsLibrary())return;
  // The gallery rebuilds its tiles on each selection. Keep the public thumbnail available offline.
  const ball=byKey('015L').thumb;
  try{
    const r=await fetch('./'+ball.path,{redirect:'error'});
    if(r.ok){
      const bytes=await r.arrayBuffer();
      if(await hashBytes(bytes)===ball.sha256)
        ball.localImage=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));
    }
  }catch{}
  const box=document.createElement('section');
  box.className='personal';box.id='localBackup';
  box.innerHTML=`<div><strong id="libTitle">更多造型</strong>
    <button id="libOpen" class="btn-ghost">載入私人圖庫</button>
    <button id="libClear" class="btn-ghost" hidden>移除圖庫</button></div>
    <p id="libNote" role="status"></p>
    <label id="libOption"><input type="checkbox" id="libPersist"> 在這個瀏覽器記住圖庫（限私人裝置）</label>
    <input type="file" id="libFile" accept=".snowpack" hidden>`;
  $('tiles').before(box);
  const file=$('libFile'),open=$('libOpen'),remove=$('libClear'),note=$('libNote');
  function show(active,text){
    $('libTitle').textContent=active?'離線圖庫 · 6 款':'離線備援';
    $('libOption').hidden=open.hidden=active;
    remove.hidden=!active;
    note.textContent=text;
    if($('accessPanel'))$('accessPanel').hidden=active;
  }
  const help='選取 .snowpack 檔，僅在此裝置讀取。已有 015L 夾具可只印成對半模。';
  show(false,help);
  open.onclick=()=>file.click();
  file.onchange=async()=>{
    const chosen=file.files[0];
    if(!chosen)return;
    file.value='';
    open.disabled=true;
    const save=$('libPersist').checked;
    note.textContent='正在核對私人圖庫…';
    try{
      if(chosen.size!==50924295)throw Error('檔案大小不符，請選取完整的 015L 私人圖庫。');
      const bytes=await chosen.arrayBuffer();
      await mountLibrary(bytes);
      let msg='僅此分頁有效。';
      if(save){
        try{await rememberLibrary('save',bytes);msg='已儲存在這個瀏覽器。'}
        catch{msg='無法儲存，僅此分頁有效。'}
      }
      show(true,msg+'選擇新造型後預設只下載半模。');
      if(step===2)gallery();
    }catch(e){note.textContent=e.message}
    finally{open.disabled=false}
  };
  remove.onclick=async()=>{
    if(!confirm('從此瀏覽器移除私人圖庫？原始檔案會保留。'))return;
    remove.disabled=true;
    let message=help;
    try{await rememberLibrary('clear')}
    catch{message='已移除此分頁的圖庫。無法確認瀏覽器儲存狀態，請清除此網站資料。'}
    for(const f of personalFiles.values())if(f.url)URL.revokeObjectURL(f.url);
    db.variants=db.variants.filter(v=>!personalFiles.has(v.model));
    personalFiles.clear();
    $('libPersist').checked=false;
    show(false,message);
    remove.disabled=false;
    choose('015L','all');
  };
  try{
    // An explicit bookmark or a remembered unlock key also opens 024D. Keep the 015L backup on disk.
    if(db.access?.shortSlide&&(launchCode||await rememberLibrary('get',null,'key')))return;
    const saved=await rememberLibrary('get');
    if(saved){
      await mountLibrary(saved);
      show(true,'已從這個瀏覽器載入。選擇新造型後預設只下載半模。');
    }
  }catch{note.textContent='未能讀取已儲存的圖庫。'+help}
}
function supportsLibrary(){
  return db.variants.some(v=>v.key==='015L')&&!db.variants.some(v=>v.series==='fit');
}
// The fragment is consumed locally. Never put it in a query, request, diagnostic or localStorage.
let launchCode=location.hash.startsWith('#open=')?location.hash.slice(6):'';
if(launchCode)history.replaceState(null,'',location.pathname+location.search);
// Choosing the bookmark while this page is already open changes only the fragment.
window.addEventListener('hashchange',()=>{
  if(location.hash.startsWith('#open='))location.reload();
});
let unlockKey=null,requestedShape=null;
const shapeNames=['小鴨','小熊','愛心','雪鳥','Ultra Ball','便便'];
function appendPersonalShapes(tiles){
  if(!db.access)return;
  const marks=['🦆','🐻','♥','🐦','◓','💩'];
  for(const [i,name] of shapeNames.entries()){
    if(db.variants.some(v=>v.shape===name))continue;
    const tile=card('mold-tile access-tile',
      '<span aria-hidden="true">'+marks[i]+'</span><strong>'+name+'</strong><small>私人書籤</small>',
      false,()=>{
        requestedShape=gen2(frame.id)&&i===2?'026-heart':frame.id==='024D'&&i===2?'024-heart':'fit-'+i;
        $('entryForm').hidden=false;
        $('entryHint').textContent='開啟'+name+'及其他五款，請使用私人書籤或輸入開啟碼。';
        $('entryCode').focus();
      });
    tile.dataset.shape=name;
    tile.title='開啟 '+name+(i===2?' · 024D / 015L':' · 015L');
    tiles.push(tile);
  }
}
function startGallery(){
  if(db.access)stepTo(2);
}
async function unseal(id,key,signal){
  if(!key||!db.access.files.includes(id)||!/^[a-f0-9]{64}$/.test(id))throw Error('請使用私人書籤。');
  const res=await fetch('./sealed/'+id+'.bin',{signal,redirect:'error',credentials:'omit'});
  if(!res.ok)throw Error('下載中斷，請重新選擇造型。');
  const bytes=new Uint8Array(await res.arrayBuffer());
  if(await hashBytes(bytes)!==id)throw Error('檔案不完整，請重新整理。');
  const decrypted=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12),
    additionalData:new TextEncoder().encode('SnowMoldStudio/015L/v1')},key,bytes.subarray(12));
  const stream=new Blob([decrypted]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}
async function importAccess(value){
  const code=value.trim().split('#open=').at(-1);
  if(!/^[A-Za-z0-9_-]{43}$/.test(code))throw Error('invalid');
  const bytes=Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0));
  return crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt']);
}
async function reveal(key){
  const raw=await unseal(db.access.index,key);
  const variants=JSON.parse(new TextDecoder().decode(raw));
  if(variants.length!==6||variants.some((v,i)=>v.key!=='fit-'+i||v.frames[0]!=='015L'||v.shape!==shapeNames[i]))
    throw Error('圖庫不相容。');
  if(unlockKey||personalFiles.size)throw Error('已開啟');
  for(const v of variants){
    v.thumb.localImage='data:image/png;base64,'+v.icon;
    delete v.icon;
  }
  if(db.access.shortSlide){
    const add=JSON.parse(new TextDecoder().decode(await unseal(db.access.shortSlide,key)));
    const ball=byKey('024D');
    if(!ball||add.heart.key!=='024-heart'||add.heart.frames.join()!=='024D'||add.heart.shape!=='愛心')throw Error('圖庫版本不符');
    add.heart.thumb=variants[2].thumb;
    variants.push(add.heart);
    ball.changeAsset=add.change;
    ball.export.unshift('both');
    ball.downloads.both=add.heart.downloads.both;
  }
  if(db.access.edition28){
    const more=JSON.parse(new TextDecoder().decode(await unseal(db.access.edition28,key)));
    if(more.heart.key!=='026-heart'||more.heart.frames.join()!=='026S')throw Error('圖庫版本不符');
    byKey('026S').changeAsset=more.change;
    db.frames.push(...more.frames);
    for(const v of [more.heart,...more.archive]){
      v.thumb=variants.find(other=>other.shape===v.shape)?.thumb||byKey('015L').thumb;
      variants.push(v);
    }
  }
  unlockKey=key;
  db.variants.push(...variants);
  $('localBackup').hidden=true;
  $('entryForm').hidden=$('entryAsk').hidden=true;
  $('entryLock').hidden=$('entryRemember').hidden=false;
  $('entryTitle').textContent='七款造型已開啟';
  $('entryHint').textContent='024D 與 026S 支援圓球與愛心，015L 支援全部七款。兩款半模不互換。';
}
async function setupAccess(){
  const backup=$('localBackup');
  if(!db.access||!backup)return;
  const panel=document.createElement('section');
  panel.id='accessPanel';panel.className='personal';
  panel.innerHTML=`<div><strong id="entryTitle">七款造型</strong>
    <button id="entryAsk">開啟六款</button>
    <button id="entryRemember" hidden>記住此裝置</button><button id="entryLock" hidden>鎖定</button></div>
    <p id="entryHint" role="status">圓球可直接下載。其他造型可用私人書籤一次開啟。</p>
    <div id="entryForm" hidden><input id="entryCode" type="password" autocomplete="off" spellcheck="false"
      aria-label="私人開啟碼" placeholder="貼上開啟碼或私人連結"><button id="entryGo">開啟</button></div>`;
  backup.before(panel);
  $('versions').after(backup);
  const hint=$('entryHint'),input=$('entryCode'),remember=$('entryRemember');
  $('entryAsk').onclick=()=>{
    $('entryForm').hidden=!$('entryForm').hidden;
    if(!$('entryForm').hidden)input.focus();
  };
  $('entryGo').onclick=async()=>{
    const value=input.value;
    input.value='';$('entryGo').disabled=true;backup.inert=true;
    try{
      await reveal(await importAccess(value));
      choose(requestedShape||(frame.id==='024D'?'024D':'fit-0'),requestedShape?'snow':'all');
      requestedShape=null;
    }catch{hint.textContent='無法開啟，請檢查開啟碼和網路。圓球與離線備援仍可使用。'}
    finally{$('entryGo').disabled=false;backup.inert=false}
  };
  input.onkeydown=e=>{if(e.key==='Enter')$('entryGo').click()};
  remember.onclick=async()=>{
    if(!confirm('只在私人電腦使用。這個瀏覽器可直接開啟六款，按「鎖定」可清除記憶。'))return;
    try{
      await rememberLibrary('save',unlockKey,'key');
      remember.hidden=true;
      hint.textContent='此瀏覽器會自動開啟七款。共用前請鎖定。';
    }catch{hint.textContent='無法儲存，請保留私人書籤。'}
  };
  $('entryLock').onclick=async()=>{
    try{await rememberLibrary('clear',null,'key')}
    catch{if(remember.hidden){hint.textContent='無法清除，請清除此網站的瀏覽資料。';return}}
    location.replace(location.pathname);
  };
  if(personalFiles.size){panel.hidden=true;launchCode='';return}
  const supplied=!!launchCode;
  try{
    const key=supplied?await importAccess(launchCode):await rememberLibrary('get',null,'key');
    if(key){
      await reveal(key);
      if(!supplied)remember.hidden=true;
    }
  }catch{
    if(supplied)hint.textContent='私人書籤無效或連線中斷。請重新開啟書籤，或使用備援。';
  }finally{launchCode=''}
}

init().catch(e=>hint(e.message+bootError));
