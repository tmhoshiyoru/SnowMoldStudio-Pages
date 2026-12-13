'use strict';
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)];
const defaults={length:68,grip:'normal',section:'standard',fit:'normal',size:56,split:0,rx:0,ry:0,rz:0,source:'ball'};
let cfg={...defaults,wall:3},file=null,custom=false,db,frame,variant,viewer,result;
let step=1,mode='all',anim=0,serial=0,downloadKind,timer,controller,debounce;
const tones={'外觀核准':'ok','工程待驗':'warn','工程通過':'ok','待修正':'warn','首次列印候選':'ok','外觀待審':'purple','工程候選':'warn','歷史研究':'muted','歷史退件':'muted'};
const groupName={travel8:'旅行八件套',standard6:'標準六件套',fixture:'僅夾具與扣件',molds:'僅成對半模',kit:'完整研究套件'};
const byId=id=>db.frames.find(f=>f.id===id);
const byKey=k=>db.variants.find(v=>v.key===k);
const family=()=>variant.shape;
const label=()=>custom?(cfg.source==='stl'?'自訂 STL':'參數圓球'):(family()==='圓球'?'標準球模 Ø56':family()+' · '+variant.version);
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
  $('count').textContent=db.frames.length+' 筆';
  $('fixtureList').replaceChildren(...db.frames.map(f=>{
    const m=f.metrics;
    const el=card('choice-card',`<div class="choice-head"><span class="choice-name"><small>${f.id}</small>${f.name}</span>${badge(f.stage)}</div>
    <div class="choice-meta">${m.qty} 件 · ${m.grams.toFixed(2)} g · ${f.id==='007'?'單件':m.box_mm[0].toFixed(1)+' mm 長 · 球模基準'}</div>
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
  const list=db.variants.filter(v=>v.shape===family());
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
  const shapes=['圓球','小鴨','小熊','愛心','雪鳥','Ultra Ball','便便'].filter(name=>db.variants.some(v=>v.shape===name));
  const tiles=shapes.map(name=>{
    const list=db.variants.filter(v=>v.shape===name);
    const v=list.find(x=>x.available&&x===variant)||list.find(x=>x.available&&x.series==='fit')||list.find(x=>x.available&&x.series==='direct')||list.find(x=>x.available&&x.frames.includes(frame.id))||list.find(x=>x.available);
    const b=card('mold-tile',`${v?'<img loading="lazy" alt="" src="'+thumbnail(name,v)+'">':''}<strong>${name==='圓球'?'標準圓球 Ø56':name}</strong><small>${list.length} 版</small>`,family()===name,()=>choose(v.key));
    b.dataset.shape=name;b.disabled=!v;return b;
  });
  if(pages)appendPersonalShapes(tiles);
  $('tiles').replaceChildren(...tiles);
  versions();
}
function status(){
  const look=custom?'':appearance(variant);
  const title=!result?'讀取中':pages&&variant.key==='015L'?'首次列印候選':pages&&!variant.export.length?variant.engineering+' · 僅預覽':!result.ok?'幾何需調整':custom?'幾何檢查通過':birdPair?'雪鳥 · 同比例比較':variant.series==='fit'?look+' · '+variant.engineering:quadKey?'四版保真比較':variant.series==='direct'?(mode==='original'?'原始檔 · 僅檢視':'旋轉受阻 · 僅預覽'):comparing?'原版與薄壁比較':look||variant.engineering;
  const tone=!result?'muted':pages&&variant.series==='fit'?'warn':!result.ok?'warn':tones[title]||'muted';
  $('statusText').textContent=(variant.series==='direct'&&(quadKey||mode==='original')?'':frame.id+' · ')+title;
  $('statusText').parentElement.className='float-card status-chip '+tone;
  $('metaTitle').textContent=quadKey||birdPair?family()+' · 同比例比較':variant.series==='direct'&&mode==='original'?family()+' · 原始 3MF':frame.id+' '+frame.name+(frame.id==='007'?'':' × '+label());
  $('footLabel').textContent=frame.id+' · '+(frame.id==='007'?'單件研究':label());
}
function stepTo(n){
  step=n;pressed('[data-step]',b=>+b.dataset.step===n);
  for(const i of [1,2,3])$('step-'+i).hidden=n!==i;
  $('btnNextStep').textContent=n===3?'回到夾具':'下一步 →';
  const panel=document.querySelector('.panel-scroll');
  panel.scrollTop=0;
  if(n===1){const b=$('fixtureList').querySelector('.selected');if(b)panel.scrollTop=b.offsetTop-$('fixtureList').offsetTop}
  if(n===2&&!custom)gallery();
  if(n===3)exportsPanel();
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
  stop();mode=m;pressed('[data-mode]',b=>b.dataset.mode===m);
  $('motionBar').hidden=['snow','original'].includes(m)||!result||frame.id==='007';
  $('metaHint').textContent=m==='original'?'適配前輪廓 · 僅供比對':m==='snow'?'深藍線為分模位置 · 雙擊重設視角':'拖曳旋轉 · 右鍵平移 · 滾輪縮放';
  const labels=m==='original'?[['#86adc3',family()==='雪鳥'?'裁切後的雪鳥原型':'原腔推定雪體']]:m==='snow'?(result&&!result.ok?[['#fc8524','倒扣'],['#eb4655','旋轉受阻'],['#9667de','薄壁'],['#9a791c','取出餘量']]:[['#175476','分模線']]):
    m==='cups'?[['#35b7bd',variant.series==='fit'?'半模 A、B 各一':'半模 ×2']]:frame.id==='007'?[['#eda836','中空卡口軸']]:
    [['#226789','握臂 ×2'],...(result?.ok?[['#36babe',variant.series==='fit'?'半模 A、B 各一':'半模 ×2']]:[]),['#efa633','軸銷'],['#ff7056',frame.id==='015L'?'陡斜面卡':'防脫卡']];
  $('partLegend').innerHTML=labels.map(([c,l])=>'<span><i style="background:'+c+'"></i>'+l+'</span>').join('');
  $('shade').hidden=/-[AB]$/.test(quadKey)||!['snow','original'].includes(m);
  if(birdPair){$('partLegend').textContent='左 · 全身原版　右 · 等比放大修正版';$('metaHint').textContent='拖曳同步旋轉 · 滾輪同步縮放'}
  if(m==='cut')angle(0);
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
        b.disabled=quadKey||birdPair?m!=='snow':['snow','original'].includes(m)?b.hidden||!data.models[m]:m!=='all'&&(!data.ok||frame.id==='007');
      }
      const desired=!data.ok&&data.models.snow?'snow':mode;
      view(document.querySelector('[data-mode="'+desired+'"]').disabled?(desired==='original'&&data.models.snow?'snow':'all'):desired);
      $('btnGuide').disabled=birdPair||!!quadKey||variant.series==='direct'&&mode==='original';hint();status();measurements();exportsPanel();
      if(!data.ok)toast(data.errors[0]);
    }catch(e){if(turn===serial){result=null;fail(e.message)}}
  },delay);
}
const pieces={arm:'握臂',cupA:'半模 A · 卡側',cupB:'半模 B · 銷帽側',pivot:'中央軸銷',clip:'防脫卡'};
const shapeCodes=['duck','bear','heart','bird','ultra-ball','poop'];
let pending=null;
function exportsPanel(){
  const fit=variant.series==='fit',stock=variant.key==='015L',study=!pages&&frame.id==='004';
  const choices=!result||birdPair?[]:study&&!result.ok?['fixture']:variant.export;
  if(!choices.includes(downloadKind))downloadKind=choices[0];
  $('exportTitle').textContent=$('metaTitle').textContent;
  $('exportState').textContent=!result?'尚未就緒':pages&&!choices.length?'僅供預覽':birdPair?'比較中':stock?'首印推薦':fit?'研究試印':study?'僅供研究':'僅供預覽';
  const details={travel8:'標準六件，另附備用軸銷、防脫卡各一',
    standard6:'握臂兩支、A／B 半模各一、軸銷與卡各一',
    fixture:'握臂兩支、軸銷與卡各一，不含模具',
    molds:family()+' · A、B 半模各一，不含握臂及扣件',
    kit:'004 握臂、扣件與本次生成的成對半模'};
  if(study){details.fixture='004 握臂與對應扣件，不含半模';details.molds='004 生成的兩片半模'}
  $('kits').replaceChildren(...choices.map(k=>{
    const b=card('kit-card','<h4>'+groupName[k]+(k==='travel8'?badge('含備品'):'')+'</h4><p></p>',k===downloadKind,()=>{downloadKind=k;exportsPanel()});
    b.querySelector('p').textContent=details[k];
    b.dataset.kit=k;return b;
  }));
  $('exportInfo').classList.toggle('trial',fit);
  $('exportInfo').textContent=!result?'請先完成模型載入或參數檢查。':birdPair?'請回模具圖庫選擇「019 · 015L 適配」再下載修正版。':
    pages&&!choices.length?'此版本只供預覽，請選有下載標示的 015L 版本。':
    fit?'外觀核准 · 工程待驗。零件開合未見碰撞，初開單側雪體最大交疊 '+variant.blocked+' mm³，可能卡雪或損傷細節。遇阻請停止。未實印。':
    stock?'首次完整列印推薦候選，尚未實印。標準套約 106.37 g，旅行套約 115.37 g。兩套都只安裝六件。':
    study?(result.ok?'名義幾何檢查通過，僅供 004 研究。':'模型未通過檢查，只能取得 004 研究夾具。'):
    '此版本未登錄試印組合。請選擇 015L 原配圓球或有提供下載的 019 配對半模。';
  const busy=pending===result&&!!result;
  $('download').disabled=!choices.length||busy;
  $('download').textContent=busy?'檔案校驗中…':!choices.length?'未開放匯出':study?'匯出研究用 STL':(fit?'下載研究試印':'下載')+' · '+groupName[downloadKind]+' ZIP';
  $('singleParts').hidden=!(choices.length&&(stock||fit));
  $('partButtons').replaceChildren();
  if(!$('singleParts').hidden)for(const [id,name] of Object.entries(pieces)){
    const b=document.createElement('button');
    b.dataset.part=id;b.textContent=name;b.disabled=busy;
    b.onclick=()=>download(id);$('partButtons').append(b);
  }
}
async function download(part=null){
  const active=result,group=downloadKind,id=frame.id,v=variant;
  if(!active||active===pending||birdPair||!v.export.includes(group))return;
  const trial=v.series==='fit';
  const label=trial?'019-'+shapeCodes[v.trial]+'-research':id==='004'?'research':'ball';
  pending=active;exportsPanel();
  try{
    const blob=await fetchDownload(part,group,id,v,active);
    if(active!==result||group!==downloadKind)return;
    if(!blob.size||blob.type!==(part?'model/stl':'application/zip'))throw Error('檔案格式異常，已停止下載。');
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download='SnowMold-'+id+'-'+label+'-'+(part||group)+(part?'.stl':'.zip');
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
  if(!pages&&k==='004'){
    if(!result.ok){note.textContent+='模具未完成，請先修正幾何。'}
    else{
      const doc=document.createElement('iframe');doc.setAttribute('sandbox','');doc.srcdoc=result.guide;doc.title='004 組裝指南';root.append(doc);
    }
  }else if(pages?variant.guide:frame.guide){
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
  choose('015L');
  if(pages)startGallery();
}
// The shared workbench calls these edition-specific data adapters.
const pages=true;
const offline=()=>location.protocol==='file:';
const bootError=' 請重新整理並確認網站資源完整。';
const thumbnail=(name,v)=>imageSource((name==='圓球'?byKey('015L'):v).thumb);
const guideUrl=v=>imageSource(v.guide);
function reflectInputs(){}
function measurements(){}
function studyPanel(){}
function reviewPanel(){
  const v=variant,eligible=v.export.length>0;
  const issue=v.blocked!=null?'初開單側雪體最大交疊 '+v.blocked+' mm³，可能卡雪。':'';
  $('pairInfo').textContent=frame.id+' · '+(eligible?(v.key==='015L'?'首次完整列印推薦候選':'研究試印 · 工程待驗'):'僅供預覽')+
    '。'+issue+(eligible?'尚未實印。請至「匯出」選擇套件或單件。':'此配對不提供 STL。');
}
async function openCatalogue(){
  const r=await fetch('./catalog.json',{cache:'no-cache'});
  if(!r.ok)throw Error('找不到模型清冊。');
  db=await r.json();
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
  data.previewHash=v.model.sha256;
  return {data,comparison:null};
}
async function fetchDownload(part,group,id,v,active){
  if(id!=='015L'||!v.frames.includes(id)||!v.export.includes(group)||active.previewHash!==v.model.sha256||
     (part&&!Object.hasOwn(pieces,part)))throw Error('版本或夾具不符，無法下載。');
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
        requestedShape='fit-'+i;
        $('entryForm').hidden=false;
        $('entryHint').textContent='開啟'+name+'及其他五款，請使用私人書籤或輸入開啟碼。';
        $('entryCode').focus();
      });
    tile.dataset.shape=name;
    tile.title='開啟 '+name+' · 015L';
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
  unlockKey=key;
  db.variants.push(...variants);
  $('localBackup').hidden=true;
  $('entryForm').hidden=$('entryAsk').hidden=true;
  $('entryLock').hidden=$('entryRemember').hidden=false;
  $('entryTitle').textContent='七款造型已開啟';
  $('entryHint').textContent='沿用 015L，換造型只需列印一對半模。';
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
      choose(requestedShape||'fit-0','snow');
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
