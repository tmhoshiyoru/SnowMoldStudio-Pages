'use strict';
// Input vertices are already in the closed CAD pose. Keep them on the GPU.
function createViewer(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!gl)throw Error('無法啟動 WebGL 2。請開啟瀏覽器硬體加速後重新載入。');
  const program=gl.createProgram();
  function compile(type,code){
    const s=gl.createShader(type);
    gl.shaderSource(s,'#version 300 es\n'+code);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
  }
  compile(gl.VERTEX_SHADER,`layout(location=0) in vec3 pos;
    layout(location=1) in vec3 normal;
    out vec3 surface;
    uniform vec2 release;
    uniform bool shortRail;
    uniform vec4 gen; // local X,Y offsets, thumb distance, central key pinch
    uniform vec3 center, shift; uniform vec4 plane;
    uniform vec2 scale, pan, hinge, yaw, pitch;
    out vec3 p;out float seam;
    void main(){
      vec3 a=pos+shift;
      if(gen.w>0.){
        float k=clamp((pos.y+9.3)/14.1,0.,1.);
        if(abs(pos.x)<3.45||pos.y>0.)
          a.x-=sign(pos.x)*gen.w*(.5*k*k*(3.-k)+max(pos.y-4.8,0.)*1.5/14.1);
      }
      float t=clamp((13.-pos.z)/26.35,0.,1.);
      if(shortRail && release.x>0.){
        // Same sectional rotation and shortening as the CAD beam model.
        float len=gen.z,s=max(0.,pos.x-gen.x-44.),u=min(len,s),k=1.82*release.x/(32.5*32.5*(3.*len-32.5));
        float theta=atan(3.*k*u*(2.*len-u)),off=pos.y-gen.y-43.475;
        float contraction=4.5*k*k*u*u*u*(4.*len*len/3.-len*u+u*u/5.);
        a.x-=contraction+off*sin(theta)+(s-u)*(1.-cos(theta));
        a.y+=k*u*u*(3.*len-u)+(s-u)*sin(theta)+off*(cos(theta)-1.);
      }else a.y+=release.x*2.55*t*t*(108.-26.35*t)/81.65;
      a.yz*=release.y;
      vec3 v=vec3(a.x*hinge.x-a.y*hinge.y,a.x*hinge.y+a.y*hinge.x,a.z)-center;
      float y=v.x*yaw.y+v.y*yaw.x;
      p=vec3(v.x*yaw.x-v.y*yaw.y,v.z*pitch.x+y*pitch.y,v.z*pitch.y-y*pitch.x);
      float ny=normal.x*yaw.y+normal.y*yaw.x;
      surface=vec3(normal.x*yaw.x-normal.y*yaw.y,normal.z*pitch.x+ny*pitch.y,normal.z*pitch.y-ny*pitch.x);
      seam=dot(vec4(pos,1.),plane);
      gl_Position=vec4(p.xy*scale+pan,-p.z/500.,1.);
    }`);
  compile(gl.FRAGMENT_SHADER,`precision highp float;
    in vec3 p;in float seam;in vec3 surface;
    out vec4 color;uniform vec3 paint;uniform bool showLine;
    void main(){
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      if(dot(surface,surface)>.01){
        vec3 smoothN=normalize(surface);
        if(dot(n,smoothN)>.66)n=smoothN;
      }
      vec3 sun=normalize(vec3(-.42,.76,.68));
      float l=max(0.,dot(n,sun));
      float spec=pow(max(0.,dot(n,normalize(sun+vec3(0,0,1)))),34.);
      vec3 lit=paint*(.48+.56*l+.12*n.z)+vec3(.115*spec)+vec3(.085,.13,.16)*pow(1.-n.z,2.);
      float w=max(.045,fwidth(seam));
      color=vec4(showLine?mix(vec3(.06,.34,.46),lit,smoothstep(.24*w,1.15*w,abs(seam))):lit,1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
  const uni=Object.fromEntries('gen shortRail release plane center shift scale pan hinge yaw pitch paint showLine'.split(' ').map(k=>[k,gl.getUniformLocation(program,k)]));
  const palette={shoe:[.32,.43,.66],gate:[1,.56,.16],now:[.22,.75,.77],then:[.22,.75,.77],arm:[.12,.40,.57],cup:[.22,.75,.77],pin:[1,.70,.26],clip:[1,.39,.27],snow:[.65,.84,.95],
    1:[1,.52,.14],2:[.94,.20,.31],4:[.6,.35,.89],8:[.61,.48,.12]};
  const rad=Math.PI/180,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const cam={yaw:-.41,pitch:.87,x:0,y:0,zoom:1},goal={...cam};
  let mode='all',angle=15,models=[],raf=0,frame='',box;
  const decode=str=>{
    const s=atob(str),bytes=new Uint8Array(s.length);
    for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);
    return bytes.buffer;
  };
  function buffer(type,array){
    const b=gl.createBuffer();gl.bindBuffer(type,b);gl.bufferData(type,array,gl.STATIC_DRAW);return b;
  }
  // Only shade snow positives smoothly. No change to shape, silhouette or face flags.
  function normals(v,f){
    const out=new Float32Array(v.length);
    for(let i=0;i<f.length;i+=3){
      const a=f[i]*3,b=f[i+1]*3,c=f[i+2]*3;
      const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2];
      const u=v[c]-v[a],w=v[c+1]-v[a+1],t=v[c+2]-v[a+2];
      for(const j of [a,b,c]){
        out[j]+=y*t-z*w;out[j+1]+=z*u-x*t;out[j+2]+=x*w-y*u;
      }
    }
    for(let j=0;j<v.length;j+=3){
      const h=Math.hypot(out[j],out[j+1],out[j+2])||1;
      for(let i=0;i<3;i++)out[j+i]/=h;
    }
    return out;
  }
  let change=null,backup=null;
  let dual=false,quad=false,detail=false,smoothLight=true;
  function load(data,id,comparison=null,closeUp=false,plane=[0,1,0,0]){
    if(backup){Object.assign(cam,backup);Object.assign(goal,backup);backup=change=null}
    gl.uniform4fv(uni.plane,plane);
    detail=closeUp;
    dual=!!comparison;quad=comparison?.length===4;canvas.dataset.ready='false';
    for(const o of models){
      gl.deleteBuffer(o.buffer);if(o.normals)gl.deleteBuffer(o.normals);
      for(const g of o.groups)gl.deleteBuffer(g.indices);
    }
    frame=id;models=[];
    for(const [side,parts] of (comparison||[data]).entries())
    for(const [key,[v,f,flags]] of Object.entries(parts)){
      const vertices=new Float32Array(decode(v)),faces=new Uint32Array(decode(f));
      if(!vertices.length||vertices.length%3||!faces.length||faces.length%3||
         !vertices.every(Number.isFinite)||faces.some(i=>i>=vertices.length/3)||
         (flags&&atob(flags).length!==faces.length/3))throw Error('網格資料異常，已停止顯示 '+key);
      const type=key.replace(/Cut$|[01]/g,'');
      const paint=({original:'snow',bolt:'pin',axle:'pin',pivot:'pin',keeper:'clip',lock:'clip',washer:'pin'})[type]||type;
      const part=key.replace(/Cut$/,'');
      const sign=part.endsWith('0')||part==='axle'?1:part.endsWith('1')?-1:0;
      const groups=[];
      function group(name,arr){groups.push({name,indices:buffer(gl.ELEMENT_ARRAY_BUFFER,arr),count:arr.length})}
      if(flags){
        const split={};
        new Uint8Array(decode(flags)).forEach((bits,i)=>{
          const code=[4,1,2,8].find(n=>n&bits)||'snow';
          (split[code]??=[]).push(faces[i*3],faces[i*3+1],faces[i*3+2]);
        });
        for(const [name,a] of Object.entries(split))group(name,new Uint32Array(a));
      }else group(paint,faces);
      const lo=[Infinity,Infinity,Infinity],hi=lo.map(n=>-n);
      for(let i=0;i<vertices.length;i++){
        const j=i%3;lo[j]=Math.min(lo[j],vertices[i]);hi[j]=Math.max(hi[j],vertices[i]);
      }
      const smooth=paint==='snow'?buffer(gl.ARRAY_BUFFER,normals(vertices,faces)):null;
      models.push({side,key,type,sign,groups,lo,hi,normals:smooth,buffer:buffer(gl.ARRAY_BUFFER,vertices)});
    }
    fit();
  }
  function shift(o){
    if(mode!=='explode')return [0,0,0];
    const s=o.sign;
    if(frame==='027K')return o.type==='clip'?[0,0,16]:[0,0,0];
    if(frame==='015L'||frame==='013L')return {arm:[0,0,s*12],cup:[0,0,s*34],pivot:[0,0,-47],clip:[0,-20,45]}[o.type];
    if(['022Q','023D','024D','026M','026L','026S'].includes(frame))return {arm:[0,0,s*12],shoe:[0,0,s*34],cup:[45,0,-s*43],pivot:[0,0,-55],clip:[0,-20,54]}[o.type]||[0,0,0];
    const newer=/^01[12]/.test(frame);
    return {pivot:[0,0,-55],keeper:[0,0,65],washer:[0,0,32],axle:[0,0,60],arm:[0,0,s*16],
      cup:[newer?32:44,0,s*16],bolt:newer?[32,0,-26*s]:[0,46*s,16*s],
      lock:newer?[32,0,41*s]:[0,0,-21*s]}[o.type]||[0,0,0];
  }
  function fit(){
    const lo=[Infinity,Infinity,Infinity],hi=lo.map(n=>-n);
    for(const o of models){
      o.visible=o.type!=='next'&&(['snow','original'].includes(mode)?o.type===mode:!['snow','original'].includes(o.type)&&
        (mode!=='cups'||o.type==='cup')&&(o.type!=='cup'||o.key.endsWith('Cut')===(mode==='cut')));
      if(!o.visible)continue;
      o.shift=shift(o);
      for(let i=0;i<3;i++){
        lo[i]=Math.min(lo[i],o.lo[i]+o.shift[i]);hi[i]=Math.max(hi[i],o.hi[i]+o.shift[i]);
      }
    }
    const span=hi.map((v,i)=>v-lo[i]);
    box=detail?{center:[0,0,0],span:[91,91,91]}:isFinite(span[0])?{center:lo.map((v,i)=>(v+hi[i])/2),span}:null;
    schedule();
  }
  let lastTime=0;
  function draw(now){
    raf=0;
    const blend=1-Math.exp(-Math.max(1,now-lastTime)/42);
    lastTime=now;
    let moving=false;
    for(const k of Object.keys(goal)){
      const diff=goal[k]-cam[k];
      if(Math.abs(diff)>.0003){cam[k]+=diff*blend;moving=true}else cam[k]=goal[k];
    }
    if(moving)schedule();
    const fullWidth=canvas.clientWidth,w=fullWidth/(dual?2:1),h=canvas.clientHeight/(quad?2:1),d=Math.min(2,devicePixelRatio*1.35);
    if(!w||!h)return;
    if(canvas.width!==Math.round(fullWidth*d)||canvas.height!==Math.round(canvas.clientHeight*d)){canvas.width=Math.round(fullWidth*d);canvas.height=Math.round(canvas.clientHeight*d)}
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    if(!box)return;
    const second=frame.startsWith('026'),wide=second&&frame!=='026S',build=change?.build;
    const shortRail=frame==='024D'||second;
    gl.uniform1i(uni.shortRail,shortRail);
    if(build){
      const u=Math.max(0,Math.min(1,(change.t-.32)/.07,(.71-change.t)/.08));
      const f=u*u*(3-2*u),size=(wide?249:215)*(1-f)+46*f;
      box={center:[(wide?31:17)*(1-f),-6*change.key*f,18*f],span:[size,size,size]};
    }else if(change)box=wide?{center:[98,32,30*change.side],span:[155,155,155]}:shortRail?{center:[68,21,24*change.side],span:[116,116,116]}:{center:[60,21,-21*change.side],span:[123,123,123]};
    const [x,y,z]=box.span,full=['snow','original','cups'].includes(mode)||frame==='007';
    const size=full?Math.max(x,y,z):Math.max(x,y);
    const margin=frame==='027K'?.76:['022Q','023D','024D','026M','026L','026S'].includes(frame)&&dual ? .82 : 1;
    const factor=(quad?Math.min(w-34,h-69)*.94/size:Math.min((w-66)*.88/size,(h-110)*.90/(full?size:Math.max(.79*x,y,z))))*cam.zoom*margin;
    gl.uniform3fv(uni.center,box.center);
    gl.uniform2f(uni.pan,2*cam.x/w,-2*cam.y/h);
    gl.uniform2f(uni.scale,2*factor/w,2*factor/h);
    for(const a of ['yaw','pitch'])gl.uniform2f(uni[a],Math.cos(cam[a]),Math.sin(cam[a]));
    gl.uniform1i(uni.showLine,mode==='snow'&&!quad);
    gl.enableVertexAttribArray(0);
    for(const o of models){
      if(build){
        const s=o.sign;
        if(o.type==='cup'&&change.t<.63)continue;
        if(o.type==='clip'&&change.t<.32)continue;
        o.shift=o.type==='cup'?[0,-s*change.lift,s*change.rise]:
          o.type==='clip'?[0,-17*change.key,0]:o.type==='pivot'?[0,0,-48*change.pin]:
          o.type==='arm'?[0,0,s*10*change.stack]:[0,0,29*change.stack];
      }else if(change){
        if(['now','then'].includes(o.type)&&(o.sign!==change.side||change.replace!==(o.type==='then')))continue;
        o.shift=!o.sign?[0,0,0]:shortRail?[0,-change.lift,change.rise]:[0,0,-change.distance];
      }else if(!o.visible)continue;
      gl.uniform4f(uni.gen,wide?29:0,wide?17:0,second?61:56,build&&o.type==='clip'?1.055*change.pinch:0);
      gl.uniform2f(uni.release,change&&o.type==='gate'?change.pull:0,
        build?(['shoe','gate'].includes(o.type)?o.sign:1):change?.side??1);
      if(dual){
        const vw=Math.floor(canvas.width/2),vh=Math.floor(canvas.height/(quad?2:1));
        gl.viewport((o.side%2)*vw,quad&&o.side<2?vh:0,vw,vh);
      }
      if(o.normals&&smoothLight&&!detail){
        gl.enableVertexAttribArray(1);gl.bindBuffer(gl.ARRAY_BUFFER,o.normals);gl.vertexAttribPointer(1,3,gl.FLOAT,false,0,0);
      }else{gl.disableVertexAttribArray(1);gl.vertexAttrib3f(1,0,0,0)}
      const a=build?24*rad*o.sign:change?0:angle*rad*o.sign;
      gl.uniform2f(uni.hinge,Math.cos(a),Math.sin(a));gl.uniform3fv(uni.shift,o.shift);
      gl.bindBuffer(gl.ARRAY_BUFFER,o.buffer);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
      for(const g of o.groups){
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.indices);gl.uniform3fv(uni.paint,palette[g.name]);
        gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_INT,0);
      }
    }
    canvas.dataset.ready=String(gl.getError()===gl.NO_ERROR);
  }
  function schedule(){
    if(!raf){
      if(performance.now()-lastTime>250)lastTime=performance.now()-16;
      raf=requestAnimationFrame(draw);
    }
  }
  function scale(ratio,x=0,y=0){
    const z=clamp(goal.zoom*ratio,.22,12),f=z/goal.zoom;
    goal.x=x+(goal.x-x)*f;goal.y=y+(goal.y-y)*f;goal.zoom=z;schedule();
  }
  function reset(view='iso'){
    const [yaw,pitch]=({sculpt:[-.22,.21],front:[0,0],side:[Math.PI/2,0],top:[0,Math.PI/2],iso:[-.41,.87]})[view];
    goal.yaw=yaw+Math.round((cam.yaw-yaw)/(2*Math.PI))*2*Math.PI;
    Object.assign(goal,{pitch,x:0,y:0,zoom:1});schedule();
  }
  const contacts=new Map();
  function pair(){
    const [a,b]=contacts.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  function point(e){
    const b=canvas.getBoundingClientRect();
    let x=e.clientX-b.left-b.width/2;
    if(dual&&e.type==='wheel')x-=Math.sign(x)*b.width/4;
    let y=e.clientY-b.top-b.height/2;
    if(quad&&e.type==='wheel')y-=Math.sign(y)*b.height/4;
    return {x,y};
  }
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerdown=e=>{
    if(contacts.size>=2)return;
    canvas.setPointerCapture(e.pointerId);contacts.set(e.pointerId,point(e));
  };
  canvas.onpointermove=e=>{
    const prev=contacts.get(e.pointerId);if(!prev)return;
    const old=contacts.size===2?pair():null,p=point(e),dx=p.x-prev.x,dy=p.y-prev.y;
    contacts.set(e.pointerId,p);
    if(old){
      const next=pair();scale(next.d/old.d,old.x,old.y);
      goal.x+=next.x-old.x;goal.y+=next.y-old.y;
    }else if(e.shiftKey||e.buttons&6){
      goal.x+=dx;goal.y+=dy;
    }else{
      const sensitivity=3.8/Math.max(310,Math.min(canvas.clientWidth,canvas.clientHeight));
      goal.yaw+=dx*sensitivity;
      if(dy)goal.pitch=clamp(goal.pitch+dy*sensitivity,-85*rad,85*rad);
    }
    schedule();
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>contacts.delete(e.pointerId);
  canvas.onwheel=e=>{
    e.preventDefault();const p=point(e);scale(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-350,350)*.0016),p.x,p.y);
  };
  canvas.ondblclick=()=>reset();
  new ResizeObserver(schedule).observe(canvas);
  function swap(state){
    if(!backup){
      backup={...goal};
      Object.assign(cam,state.build?{yaw:2.87,pitch:.91,x:0,y:0,zoom:1}:{yaw:-Math.PI/2-(frame==='024D'||frame.startsWith('026') ? .19:.085),pitch:.065,x:0,y:0,zoom:1});Object.assign(goal,cam);
    }
    change=state;schedule();
  }
  return {load,reset,scale,swap,smooth(on){smoothLight=on;schedule()},mode(m){mode=m;fit()},angle(a){angle=a;schedule()}};
}
