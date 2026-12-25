'use strict';
const $ = selector => document.querySelector(selector);
const scene=$('#scene'), canvas=$('canvas'), ctx=canvas.getContext('2d');
const dialog=$('dialog'), intro=$('#intro'), sound=$('#sound');
const primary=$('#primary'),developer=$('#developer');
let items=[...primary.querySelectorAll('button')];
const light=$('#light'), reduce=$('#reduce'), volume=$('#volume');
const random=Math.random;
let selected=0, audio, master, noise, muted=false, timers=[];
let settings={volume:55,hudOpacity:66,hudHints:true,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches};
settings.light=!settings.reduce;
try{Object.assign(settings,JSON.parse(localStorage.getItem('pesadilla.menu')))}catch{}
volume.value=settings.volume;
light.checked=settings.light;
reduce.checked=settings.reduce;
$('#hud-opacity').value=settings.hudOpacity;$('#hud-hints').checked=settings.hudHints;
function apply(){
  document.body.classList.toggle('still',reduce.checked);
  document.body.style.setProperty('--hud-alpha',String(+$('#hud-opacity').value/100));
  if(reduce.checked) scene.classList.remove('haunt');
  if(master) master.gain.setTargetAtTime(muted?0:volume.value/100,audio.currentTime,.08);
  sound.querySelector('span').textContent=audio?.state!=='running'||muted||+volume.value===0?'Activar sonido':'Silenciar';
  $('#wave').setAttribute('d',audio?.state!=='running'||muted||+volume.value===0?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14');
  try{localStorage.setItem('pesadilla.menu',JSON.stringify({volume:+volume.value,light:light.checked,reduce:reduce.checked,hudOpacity:+$('#hud-opacity').value,hudHints:$('#hud-hints').checked}))}catch{}
}
apply();
dialog.oninput=e=>{if(e.target===volume)muted=false;apply()};

// A read-only local diagnostic. The latest measured scene is kept separate
// from the currently selected profile, which can be changed in the menu.
const qualityDiagnostic=$('#quality-diagnostic');
function refreshQualityDiagnostic(){
 const stats=window.visualQuality?.stats?.()??{},m=stats.measurement,heap=stats.jsHeapBytes;
 const profiles={auto:'Automática',high:'Alta',stable:'Estable'},scenes={adventure:'Aventura',survival:'Supervivencia',rescue:'Rescate',explore:'Explorador',fight:'Club de la lucha'};
 const format=(n,unit='')=>Number.isFinite(n)?n.toLocaleString('es-ES',{maximumFractionDigits:2})+unit:'No disponible';
 const reading=$('#quality-reading');reading.replaceChildren();
 const add=(name,value)=>{const a=document.createElement('dt'),b=document.createElement('dd');a.textContent=name;b.textContent=value;reading.append(a,b)};
 const measured=!!m&&Number.isFinite(m.renderedAtMs);
 add('Perfil elegido',profiles[stats.mode]||'No disponible');
 add('Última escena',measured?`${scenes[m.scene]||m.scene} · ${profiles[m.profile]||m.profile}`:'Sin una escena medida todavía');
 if(measured){
  add('Último nivel / escala',`${m.lastTier+1} · ${format(m.scale*100,' %')}`+(m.initialScale!==m.scale?' (adaptación automática durante la muestra)':''));
  add('Vista / resolución',`${m.viewportWidth} × ${m.viewportHeight} CSS / ${m.width} × ${m.height} px · DPR renderizador ${format(m.pixelRatio)}`);
 }
 add('RAF p95 / mediana',stats.rafMs?`${format(stats.rafMs.p95,' ms')} / ${format(stats.rafMs.median,' ms')} · ${stats.rafMs.samples} muestras`:'Sin muestras');
 add('CPU p95 / mediana',stats.cpuSubmitMs?`${format(stats.cpuSubmitMs.p95,' ms')} / ${format(stats.cpuSubmitMs.median,' ms')} · ${stats.cpuSubmitMs.samples} muestras`:'Sin muestras');
 add('Geometrías / texturas',measured?`${format(m.geometryCount)} / ${format(m.textureCount)}`:'No disponible');
 add('Heap JS (actual)',heap?`${format(heap.usedBytes,' B usados')} / ${format(heap.totalBytes,' B reservados')}`:'No disponible en este navegador');
 $('#quality-notice').textContent='';
 return {...stats,exportedAt:new Date().toISOString(),measurementScope:'Última escena del edificio o asalto del Club. Intervalos y CPU positivos y finitos con la pestaña visible; últimos 160 de cada tipo (incluye fotogramas lentos). Heap JS aproximado cuando el navegador lo expone.',sampleDevice:'Navegador local; no es una certificación de dispositivo físico'};
}
qualityDiagnostic.addEventListener('toggle',()=>{if(qualityDiagnostic.open)refreshQualityDiagnostic()});
$('#quality-refresh').onclick=refreshQualityDiagnostic;
$('#quality-copy').onclick=async()=>{
 const report=JSON.stringify(refreshQualityDiagnostic(),null,2);
 try{await navigator.clipboard.writeText(report);$('#quality-notice').textContent='Informe copiado.'}
 catch{$('#quality-notice').textContent='El navegador no permitió copiar. Usa Guardar JSON.'}
};
$('#quality-save').onclick=()=>{
 const report=refreshQualityDiagnostic(),url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
 const link=document.createElement('a');link.href=url;link.download='pesadilla-rendimiento.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
 $('#quality-notice').textContent='Informe preparado para descargar.';
};


// Filtered stereo noise, with separate envelopes for the crack and rolling echoes.
function layer(frequency,level,start,duration=0){
  const src=audio.createBufferSource(), filter=audio.createBiquadFilter(), gain=audio.createGain();
  src.buffer=noise; src.loop=true;
  filter.frequency.value=frequency;
  filter.Q.value=.6;
  src.connect(filter).connect(gain).connect(master);
  gain.gain.setValueAtTime(0,start);
  gain.gain.linearRampToValueAtTime(level,start+(duration?.07:1));
  if(duration){
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
  }
  src.start(start,random()*6);
  if(duration)src.stop(start+duration);
}
function enable(){
  if(!audio && window.AudioContext){
    audio=new AudioContext();
    audio.onstatechange=apply;
    master=audio.createGain(); master.gain.value=0;
    master.connect(audio.createDynamicsCompressor()).connect(audio.destination);
    noise=audio.createBuffer(2,audio.sampleRate*8,audio.sampleRate);
    for(let c=0;c<2;c++){
      const data=noise.getChannelData(c);
      for(let n=0;n<data.length;n++)data[n]=random()*2-1;
    }
    layer(5100,.072,audio.currentTime);
    layer(870,.23,audio.currentTime);
    layer(165,.38,audio.currentTime);
    apply();
  }
  if(audio?.state==='suspended' && !document.hidden)audio.resume().catch(apply);
}
function thunder(){
  if(audio?.state!=='running'||document.hidden)return;
  const t=audio.currentTime+.7+random()*1.6;
  layer(910,.7,t,.85);
  for(let i=0;i<6;i++)layer(180-i*19,2.5-i*.23,t+i*.47+random()*.22,3+random()*3);
}
sound.onclick=()=>{
  muted=audio?.state==='running' && !muted && +volume.value>0;
  if(!+volume.value)volume.value=55;
  if(!muted)enable();
  apply();
};
// Try autoplay first. A suspended context needs a user gesture to resume.
for(const event of ['pointerdown','touchend','keydown','click']){
  document.addEventListener(event,e=>{
    if(!sound.contains(e.target) && !muted && audio?.state!=='running')enable();
  },true);
}
document.onvisibilitychange=()=>{
  if(document.hidden)audio?.suspend().catch(apply);
  else enable();
};
enable();
// Draw the discharge in scene coordinates, keeping it above the roof.
let w,h,drops,ripples,sceneFrame,next=1500,strike=-5000,bolt,last=0,haunt=8000;
function resize(){
  w=canvas.width=innerWidth; h=canvas.height=innerHeight;
  const r=scene.getBoundingClientRect();sceneFrame={x:r.left,y:r.top,w:r.width,h:r.height};
  // Separate focal planes; closer droplets move faster and streak farther.
  const count=Math.floor(Math.min(1700,w*h/780));
  drops=[.38,.68,1].map((z,i)=>Array.from({length:Math.round(count*[.5,.34,.16][i])},()=>({x:random()*w,y:random()*h,z:z*(.85+.3*random())})));
  ripples=Array.from({length:Math.min(80,Math.floor(w/19))},()=>({x:random()*w,depth:random(),age:random()}));
}
resize();addEventListener('resize',resize);
function fork(path,x,y,X,Y,depth){
  if(!depth){path.lineTo(X,Y);return}
  const d=Math.hypot(X-x,Y-y)*.28;
  const a=(x+X)/2+d*(random()-.5),b=(y+Y)/2+d*(random()-.5);
  fork(path,x,y,a,b,depth-1);
  fork(path,a,b,X,Y,depth-1);
}
function flash(t){
  const r=scene.getBoundingClientRect(),x=r.left+r.width*(.42+random()*.09),y=r.top+.11*r.height;
  bolt=new Path2D();
  for(const [dx,dy] of [[.14,-.14],[-.075,.18],[-.11,-.04],[-.02,.13]]){
    bolt.moveTo(x,y);fork(bolt,x,y,x+r.width*dx,y+r.height*dy,7);
  }
  strike=t;next=t+8500+random()*9500;
  thunder();
}
// Share decoded textures with the game. Only render the visitor during his crossing.
let portraitMaps,visitor,preparing=false,crossing=-Infinity
function gonzaloImages(){
 return portraitMaps??=fetch('gonzalo-maps.json').then(r=>r.json()).then(data=>Promise.all(data.map(async url=>{
  const im=new Image();im.src=url;await im.decode();return im
 }))).catch(e=>{portraitMaps=null;throw e})
}
async function prepareVisitor(){
 preparing=true
 try{
  const T=THREE,images=await gonzaloImages()
  if(window.club?.active||window.office?.active||reduce.checked)return
  const actor=makeGonzalo(images),room=new T.Scene()
  const camera=new T.OrthographicCamera(-.995,.995,.55,-.55,.1,10)
  camera.position.set(0,1.35,4)
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.setSize(342,189,false)
  room.add(actor.root,new T.HemisphereLight(0x9fc5db,0x384548,.55))
  for(const [color,i,x,y,z] of [[0xffffd9,4,-2,4,-3],[0xbcd9de,.85,3,2,1]]){
   const lamp=new T.DirectionalLight(color,i)
   lamp.position.set(x,y,z);room.add(lamp)
  }
  // Never display a shader warm-up frame or a stale pose from a previous visit.
  await renderer.compileAsync(room,camera)
  renderer.render(room,camera)
  renderer.clear()
  scene.querySelector('i').append(renderer.domElement)
  let finished=false
  visitor=t=>{
   if(t>=4){
    if(!finished)renderer.clear()
    finished=true
    return
   }
   finished=false
   const glance=Math.exp(-((t-2)**2)/.32)
   actor.root.position.x=-1.42+.71*t
   actor.root.rotation.y=1.48-.37*glance
   actor.pose(t,5.2*t,.78,0,0,6,-.9*glance)
   renderer.render(room,camera)
  }
 }catch(e){console.warn(e);haunt=performance.now()+30000}
 finally{preparing=false}
}
// Practical lamps in the reference photograph, independent of screen crop.
const weatherPools=[[.266,.796,.055,.14],[.358,.824,.050,.15],[.487,.776,.061,.17],[.626,.809,.048,.12]];
function exposure(px,py){
  const u=(px-sceneFrame.x)/sceneFrame.w,v=(py-sceneFrame.y)/sceneFrame.h;
  if(v<.52||u<.12||u>.77)return 0;
  let b=0;
  for(const [a,h,rx,ry] of weatherPools){const x=(u-a)/rx,y=(v-h)/ry,d=x*x+y*y;if(d<5)b=Math.max(b,Math.exp(-d))}
  return b
}
function frame(t){
  if(window.club?.active||window.office?.active){requestAnimationFrame(frame);return}
  requestAnimationFrame(frame);
  if(t>haunt-2200&&!visitor&&!preparing&&intro.hidden&&!reduce.checked)prepareVisitor()
  if(t>haunt && visitor && intro.hidden && !reduce.checked){
    crossing=t;scene.classList.add('haunt');
    haunt=t+34000+random()*28000;
  }
  if(scene.classList.contains('haunt')){
    const elapsed=(t-crossing)/1000
    visitor(elapsed)
    if(elapsed>=7)scene.classList.remove('haunt')
  }
  if(t-last<16)return;
  const dt=Math.min(45,t-last);last=t;
  ctx.clearRect(0,0,w,h);
  if(t>next)flash(t);
  const age=t-strike;
  if(age<1300 && light.checked){
    const k=Math.exp(-age/330);
    ctx.save();ctx.globalAlpha=k;
    const glow=ctx.createRadialGradient(w*.45,0,0,w*.45,0,w*.55);
    glow.addColorStop(0,'#c3deffbb');glow.addColorStop(1,'#97baff1f');
    ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    ctx.shadowColor='#94d7ff';ctx.shadowBlur=10;ctx.strokeStyle='#e5f7ff';
    ctx.globalAlpha=k*k;ctx.stroke(bolt);ctx.restore();
  }
  if(reduce.checked)return;
  const wind=.14+.045*Math.sin(t*.0007);
  const F=sceneFrame;
  drops.forEach((plane,i)=>{
    const streaks=[new Path2D(),new Path2D(),new Path2D()];
    for(const d of plane){
      const len=3+d.z*d.z*22;
      d.y+=dt*d.z*1.35;d.x-=dt*d.z*wind*1.35;
      if(d.y>h+40){d.y=-random()*35;d.x=random()*w}
      if(d.x<-40)d.x+=w+40;
      const b=exposure(d.x,d.y),path=streaks[b>.48?2:b>.14?1:0];
      path.moveTo(d.x,d.y);path.lineTo(d.x+len*wind,d.y-len);
    }
    ctx.lineWidth=[.42,.64,.91][i];
    for(let b=0;b<3;b++){
      ctx.strokeStyle=b===2?'rgba(234,207,166,'+(.21+i*.085)+')':b===1?'rgba(202,214,220,'+(.12+i*.045)+')':'rgba(170,192,209,'+(.065+i*.023)+')';
      ctx.stroke(streaks[b])
    }
  });
  // Small expanding drops on the wet pavement, rather than random flicker.
  ctx.lineWidth=.65;
  for(const r of ripples){
    r.age+=dt/560;
    if(r.age>=1){r.age-=1;r.x=random()*w;r.depth=random()}
    const u=(r.x-F.x)/F.w;
    const y=F.y+F.h*(.788+.073*u+(.20-.053*u)*r.depth),radius=(1+7*r.age)*(.37+.72*r.depth);
    if(y<0||y>h)continue;const lit=exposure(r.x,y);
    ctx.beginPath();ctx.ellipse(r.x,y,radius,Math.max(.15,radius*.14),0,0,Math.PI*2);
    ctx.strokeStyle=`rgba(${lit>.30?'242,214,167':'183,208,223'},${(.10+.26*lit)*(1-r.age)})`;ctx.stroke();
  }
}
requestAnimationFrame(frame);

function select(i){
  selected=(i+items.length)%items.length;
  items.forEach((el,j)=>el.classList.toggle('active',j===selected));
}
function panel(i,fight=false){
  dialog.classList.toggle('choose-fighter',fight);
  $('#heading').textContent=fight?'Elige a tu luchador':['Opciones','Créditos','Elige tus enemigos','Roadmap gráfico','Controles'][i];
  dialog.querySelectorAll('section').forEach((el,j)=>el.hidden=j!==i);
  if(i===0&&qualityDiagnostic.open)refreshQualityDiagnostic();
  if(i===3)renderVisualRoadmap();
  if(i===4)renderControlGuide();
  dialog.showModal();
  if(i===2){$('#roster').scrollTop=0;const b=rosterSubjects[0];previewSubject(b);b.focus({preventScroll:true});}
  if(i===4)$('#control-mode').focus();
  if(i===3){
    const roadmap=$('#visual-roadmap');roadmap.scrollTop=0;roadmap.focus();
  }
}
function openRoadmapView(hash){
 // Start the Explorer before a pointer over the newly uncovered menu can
 // select a different item; keep Roadmap selected when returning with M.
 location.hash=hash;
 dialog.close();
 select(items.findIndex(el=>el.dataset.action==='roadmap'));
 office.enter(true);
}
$('#back').onclick=()=>dialog.close();
$('#control-help').onclick=()=>panel(4);
dialog.onclose=()=>{if(!office.active&&!club.active){if(!$('#control-guide').hidden)$('#control-help').focus();else items[selected].focus()}};
const choices=[...document.querySelectorAll('#roster button')]
// A contact sheet alongside a legible portrait. Hover/focus previews; activation still starts immediately.
const rosterSubjects=choices.filter(b=>b.dataset.enemy!=='all');
const preview=document.createElement('aside');preview.id='identity-preview';preview.setAttribute('aria-hidden','true');
preview.innerHTML='<div class="negative"><i></i></div><div class="slate"><small></small><strong></strong><span></span></div>';
$('#roster').before(preview);
function previewSubject(b){
 const n=rosterSubjects.indexOf(b);if(n<0)return;
 preview.style.setProperty('--portrait',n*10+'%');
 preview.querySelector('small').textContent='FICHA '+String(n+1).padStart(2,'0')+' / '+String(rosterSubjects.length).padStart(2,'0');
 preview.querySelector('strong').textContent=b.textContent;
 preview.querySelector('span').textContent=dialog.classList.contains('choose-fighter')?'Club de la lucha  ·  Competidor':'Supervivencia  ·  Adversario';
}
for(const b of rosterSubjects){
 b.addEventListener('focus',()=>previewSubject(b));b.addEventListener('pointerenter',()=>previewSubject(b));
}
for(const choice of choices)choice.onclick=()=>{
 dialog.close()
 if(dialog.classList.contains('choose-fighter'))club.enter(choice.dataset.enemy)
 else office.enter(false,true,choice.dataset.enemy)
}
dialog.onkeydown=e=>{
 if($('#roster').hidden||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault()
 const list=[...choices.filter(b=>b.offsetWidth),$('#back')],current=document.activeElement,idx=list.indexOf(current);
 const n=list.length,delta=['ArrowDown','ArrowRight'].includes(e.key)?1:-1;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'||idx<0){list[(idx+delta+n)%n].focus();return}
 const box=b=>{const r=b.getBoundingClientRect();return {b,x:r.left+r.width/2,y:r.top+r.height/2}};
 const origin=box(current),rows=list.filter(b=>b!==current).map(box).filter(q=>(q.y-origin.y)*delta>2);
 rows.sort((a,b)=>Math.abs(a.y-origin.y)-Math.abs(b.y-origin.y)||Math.abs(a.x-origin.x)-Math.abs(b.x-origin.x));
 // Row-first navigation on the visual contact sheet, including the shared/random row.
 (rows[0]?.b??list[delta>0?0:n-1]).focus();
}
function finish(){
  timers.forEach(clearTimeout);timers=[];
  intro.hidden=true;intro.style.background='';intro.querySelector('p').style.opacity=0;
  document.body.classList.remove('play');$('main').inert=false;
  office.enter();
}
function start(){
  office.captureMouse();
  intro.hidden=false;$('main').inert=true;
  document.body.classList.add('play');
  intro.querySelector('button').focus();
  const subtitle=intro.querySelector('p');
  function cue(ms,fn){timers.push(setTimeout(fn,ms))}
  cue(2700,()=>intro.style.background='black');
  cue(4800,()=>{subtitle.textContent='Tajonar · 02:17';subtitle.style.opacity=1});
  cue(6900,()=>subtitle.style.opacity=0);
  cue(7050,finish);
}
intro.querySelector('button').onclick=finish;
function showMenu(dev){
  items[selected].classList.remove('active');
  primary.hidden=dev;
  developer.hidden=!dev;
  items=[...(dev?developer:primary).querySelectorAll('button')];
  select(dev?0:items.findIndex(b=>b.dataset.action==='developer'));
  items[selected].focus();
}
const actions={
  rescue:()=>office.enter(false,true,'rescue'),
  survival:()=>panel(2),
  fight:()=>panel(2,true),
  developer:()=>showMenu(true),
  adventure:start,
  explore:()=>office.enter(true),
  options:()=>panel(0),
  credits:()=>panel(1),
  roadmap:()=>panel(3),
  back:()=>showMenu(false)
};
for(const el of document.querySelectorAll('nav button')){
  el.onpointerenter=el.onfocus=()=>select(items.indexOf(el));
  el.onclick=()=>{select(items.indexOf(el));actions[el.dataset.action]()};
}
document.onkeydown=e=>{
  if(window.club?.active||window.office?.active)return;
  if(dialog.open)return;
  if(!intro.hidden){if(e.key==='Escape')finish();return}
  if(e.key==='Escape'&&!developer.hidden){showMenu(false);return}
  if(['ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();enable();select(selected+(e.key==='ArrowUp'?-1:1));items[selected].focus();
  }
  if(e.key==='Enter' && document.activeElement===document.body){e.preventDefault();items[selected].click()}
};
