'use strict'
window.club=(()=>{
 const view=document.createElement('div')
 view.id='club';view.hidden=true;document.body.append(view)
 const bar='<section><strong><span></span><em></em></strong><div class="meter"><i></i></div><div class="meter guard"><i></i></div></section>'
 view.innerHTML=`<canvas></canvas><div class="glass"></div>
 <div class="score">${bar}<div class="round"><small>Asalto</small><span></span></div>${bar}</div>
 <div class="call"></div>
 <div class="guide"><kbd>W S</kbd> Acercar / alejar <kbd>A D</kbd> Rodear <kbd>J</kbd> Izquierda <kbd>K</kbd> Derecha <kbd>Espacio</kbd> Bloquear</div>
 <div class="pad"><div class="stick"><b></b></div><button data-hand="left">Izq.<br>Rápida</button><button data-hand="right">Der.<br>Fuerte</button><button data-hand="guard">Bloquear</button></div>
 <div class="club-actions"><button class="help" aria-label="Mostrar ayuda de controles" aria-expanded="false">?</button><button class="exit">Menú</button></div>
 <div class="intro"><div class="tag"></div><h2></h2></div>
 <div class="result" hidden><div class="tag"></div><h2></h2><button class="go"></button><button class="quit">Volver al menú</button></div>`
 const find=s=>view.querySelector(s),pad=find('.pad'),stick=find('.stick'),scores=view.querySelectorAll('section')
 let guideShown=false,guideTimer;
 function showGuide(on){guideShown=on;find('.guide').hidden=!on;find('.help').setAttribute('aria-expanded',String(on));find('.guide').textContent=compactControlTip('fight',view.classList.contains('touch'))}
 function toggleGuide(){clearTimeout(guideTimer);showGuide(!guideShown)}
 find('.help').onclick=toggleGuide;
 new ResizeObserver(()=>{if(!view.hidden)view.style.setProperty('--club-score-bottom',Math.ceil(find('.score').getBoundingClientRect().bottom+7)+'px')}).observe(find('.score'));
 const names=Object.fromEntries(choices.map(o=>[o.dataset.enemy,o.textContent]))
 const api={active:false,enter},keys=new Set(),pointers=new Map()
 const {match,clamp}=duelRules,rounds=duelRules.order.length-1
 let ring,loading,game,chosen,phase='',round=0,time=0,stamp,frac,frameId,ticket=0,notice='',hold=0,shake=0,cheer=0
 let forward=0,side=0,stickId=null,buffer=null
 function tone(from,to,duration,volume,type='sine',delay=0){
  if(!audio||muted)return
  const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain()
  o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+duration)
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
  o.connect(g).connect(master);o.start(t);o.stop(t+duration)
 }
 function bell(){
  for(const n of [1,2.1,3.8])tone(670*n,668*n,1.5/n,.24/n)
 }
 // A cluster of moving vocal harmonics, whistles and scattered claps.
 function roar(size){
  if(!audio||muted)return
  const t=audio.currentTime
  layer(690,.4*size,t,1.25)
  for(let i=0;i<10;i++){
   const start=random()*.33,hz=145+random()*183
   for(const h of [1,2,3,4,5])tone(hz*h,hz*h*(.8+random()*.68),.38+random()*.58,size*(h===3?.013:.006),'sine',start)
   layer(1900,.18*size,t+random()*.83,.09)
  }
  if(size>.8)tone(1340,2080,.45,.055,'sine',.16)
 }
 function event(kind,d){
  if(kind==='miss'){if(d===game.b){notice='Fuera de alcance';hold=.4}if(audio)layer(600,.25,audio.currentTime,.18);return}
  if(kind==='ko'){
   phase='ko';time=0;clear();bell();roar(1);return
  }
  const msg={block:'Bloqueo',parry:'¡Contraataca!',break:'Guardia rota',hit:d===game.p?'Te han dado':'¡Impacto!'}
  hold=.36;notice=kind==='parry'&&d===game.b?'¡Te han parado!':msg[kind]
  if(kind==='hit'||kind==='break'){shake=.15;tone(156,39,.2,.65);if(cheer<=0){roar(.46);cheer=1.5}}
  else tone(310,133,.13,.2)
  if(audio)layer(1100,.55,audio.currentTime,.12)
 }
 function clear(){
  keys.clear();pointers.clear();stickId=buffer=null;forward=side=0;stick.firstElementChild.style.transform=''
  for(const b of pad.querySelectorAll('button'))b.classList.remove('down')
 }
 function leave(){
  api.active=false;ticket++;cancelAnimationFrame(frameId);clearTimeout(guideTimer);view.hidden=true;clear()
  $('main').inert=false;items[selected].focus()
 }
 find('.exit').onclick=find('.quit').onclick=leave
 async function enter(id){
  const n=++ticket
  chosen=id;round=0;api.active=true;view.hidden=false;$('main').inert=true
  view.classList.toggle('touch',matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0)
  phase='loading';showGuide(false);clearTimeout(guideTimer);find('.intro').hidden=false;find('.intro h2').textContent='Preparando el círculo'
  find('.intro .tag').textContent='El club de la lucha'
  for(const o of [pad,find('.guide'),find('.score'),find('.result'),find('.call')])o.hidden=true
  try{
   ring=await (loading??=makeRing(find('canvas')))
   if(n===ticket)start()
  }catch(e){loading=null;console.error(e);find('.intro h2').textContent='Error al cargar los luchadores'}
 }
 function start(){
  clear();game=match(chosen,round,event);ring.arrange(game)
  phase='intro';time=frac=hold=shake=cheer=0;stamp=0
  find('.intro').hidden=false;find('.result').hidden=true
  find('.intro .tag').textContent='Asalto '+(round+1)+' de '+rounds+'   /   Rival' 
  find('.intro h2').textContent=names[game.b.id]
  find('.round span').textContent=(round+1)+' / '+rounds
  scores[0].querySelector('span').textContent=names[chosen];scores[1].querySelector('span').textContent=names[game.b.id]
  scores[0].querySelector('em').textContent='Tú';scores[1].querySelector('em').textContent='Rival'
  find('.score').hidden=pad.hidden=find('.call').hidden=true;showGuide(false)
  roar(.85);frameId=requestAnimationFrame(frame)
 }
 function result(){
  phase='result'
  const win=!game.b.hp,champion=win&&round===rounds-1
  find('.result').hidden=false
  find('.result .tag').textContent=champion?rounds+' victorias · '+names[chosen]:'Asalto '+(round+1)+'   /   '+names[game.b.id]
  find('.result h2').textContent=champion?'¡Has ganado el club!':win?'Victoria':'Derrota'
  const go=find('.go')
  go.textContent=champion?'Nuevo circuito':win?'Siguiente rival':'Repetir asalto'
  go.onclick=()=>{round=champion?0:win?round+1:round;start()}
  go.focus()
 }
 function advance(dt){
  time+=dt;hold-=dt;shake-=dt;cheer-=dt
  if(phase==='intro'&&time>=2.6){
   phase='fight';time=0;find('.intro').hidden=true
   find('.score').hidden=pad.hidden=find('.call').hidden=false;showGuide($('#hud-hints').checked);clearTimeout(guideTimer);if($('#hud-hints').checked)guideTimer=setTimeout(()=>showGuide(false),4300)
   notice='¡A luchar!';hold=.6;bell()
  }
  if(phase==='fight'){
   if(buffer&&(time>buffer.until||game.strike(buffer.hand)))buffer=null
   game.step(dt,{forward:forward+keys.has('KeyW')-keys.has('KeyS'),side:side+keys.has('KeyD')-keys.has('KeyA'),guard:keys.has('Space')||keys.has('KeyL')||[...pointers.values()].includes('guard')})
   if(cheer< -3){cheer=1+random()*2;roar(.32)}
  }else if(phase==='ko'&&time>1.8)result()
 }
 function frame(now){
  if(!api.active||phase==='result')return
  const ms=stamp?now-stamp:0;stamp=now
  frac+=Math.min(.12,ms/1000)
  while(frac>=1/60&&phase!=='result'){advance(1/60);frac-=1/60}
  if(phase==='result')return
  const intro=phase==='intro'?clamp((2.5-time)/1.12):0,fall=phase==='ko'?clamp(time/.58):0
  ring.draw(game,game.time+(phase==='fight'?0:time),intro*intro*(3-2*intro),fall*fall,reduce.checked?0:Math.max(0,shake)*.26*Math.sin(time*93),ms)
  for(const [i,f] of [game.p,game.b].entries()){
   const bars=scores[i].querySelectorAll('i')
   bars[0].style.width=f.hp+'%';bars[1].style.width=f.guard+'%'
  }
  const h=game.b.attack
  find('.call').textContent=phase==='ko'?'¡K. O.!':h&&!h.done?(h.power?'¡Derecha!':'¡Izquierda!'):hold>0?notice:game.p.blocking?'Guardia':game.b.blocking?'Rival en guardia':''
  frameId=requestAnimationFrame(frame)
 }
 function press(hand){
  if(phase!=='fight'||hand==='guard')return
  if(!game.strike(hand))buffer={hand,until:time+.18}
  else if(game.p.repeat>0){notice='Alterna los puños';hold=.52}
 }
 addEventListener('keydown',e=>{
  if(!api.active)return
  if(e.code==='Escape'){leave();return}
  if(e.code==='KeyI'&&!e.repeat){toggleGuide();return}
  if(phase==='result')return
  if(!['KeyW','KeyS','KeyA','KeyD','KeyJ','KeyK','KeyL','Space'].includes(e.code))return
  e.preventDefault();if(e.repeat)return
  keys.add(e.code)
  if(e.code==='KeyJ'||e.code==='KeyK')press(e.code==='KeyJ'?'left':'right')
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',clear)
 document.addEventListener('visibilitychange',()=>{clear();stamp=0})
 function steer(e){
  if(stickId!==e.pointerId)return
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
  const m=Math.max(Math.hypot(x,y),r.width*.26)
  side=x/m;forward=-y/m
  stick.firstElementChild.style.transform='translate('+side*r.width*.26+'px,'+(-forward*r.width*.26)+'px)'
 }
 stick.onpointermove=steer
 for(const el of pad.children){
  el.onpointerdown=e=>{
   e.preventDefault();el.setPointerCapture(e.pointerId)
   if(el===stick){stickId=e.pointerId;steer(e);return}
   pointers.set(e.pointerId,el.dataset.hand);el.classList.add('down');press(el.dataset.hand)
  }
  el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
   pointers.delete(e.pointerId);el.classList.remove('down')
   if(stickId===e.pointerId){stickId=null;forward=side=0;stick.firstElementChild.style.transform=''}
  }
 }
 return api
})()
