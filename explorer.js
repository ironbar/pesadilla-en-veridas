'use strict';
// Positions in metres, angles in radians, vertical field of view in degrees.
function makeExplorer(root, go, capture, nudge){
 const views=[
  ['Entrada',17.28,1.61,21.51,-.135,-.046],
  ['Recepción',16.39,1.57,19.36,-.77,-.06],
  ['Mampara',19.06,1.56,18.05,-1.89,0],
  ['Oficina',23.25,1.58,17.45,-.117,-.12],
  ['Pasillo',13.49,1.61,14.57,1.57,0],
  ['Escalera',15.29,1.61,12.58,0,.12],
  ['Distribuidor',18.39,5.01,15.95,3.14,-.06],
  ['Sala oeste',15.85,5.01,6.06,1.51,-.09],
  ['Sala este',23.11,5.01,16.18,-1.94,-.09],
  ['Reuniones',32.89,5.01,10.87,1.57,-.06],
  ['Rellano',15.32,-1.79,12.55,0,.06],
  ['Comedor',26.65,-1.79,19.66,1.57,-.07],
  ['Cocina',18.99,-1.79,20.05,1.89,-.14],
  ['Billar',28.61,-1.76,19.94,-1.52,-.177],
  ['Salón de actos',29.36,-1.79,13.84,0,-.116],
  ['Garaje',5,-1.79,15.8,0,-.08],
  ['Acceso al salón',24.18,-1.79,15.91,-1.49,-.13],
  ['Escenario',28.34,-1.79,13.69,-1.53,-.14],
  ['Fregaderos',16.29,-1.79,18.26,2.38,-.16],
  ['Lectura',17.72,5.01,16.56,2.69,-.11],
  ['Pizarra',23.28,1.59,11.42,1.57,-.04],
  ['Servidores',19.91,4.62,12.41,1.571,-.055],
  ['Entrada al comedor',17.12,-1.79,16.67,-2.61,-.19],
  ['Escalera abierta',16.3,1.58,18.3,-.17,-.05],
  ['Pasillo oeste',18.34,5.01,12.52,0,-.08]
 ]
 const panel=document.createElement('div')
 panel.id='survey'
 panel.innerHTML=`<label class="survey-zone"><span>Localización</span><select aria-label="Ir a una zona"><option value="">Ir a una zona…</option></select></label>
 <button data-clean title="Ocultar todo · H o un toque para volver" aria-label="Vista limpia; H o un toque sin arrastrar para volver">Vista limpia</button><button data-shot aria-label="Descargar foto sin controles">Foto</button>
 <button data-avatar aria-pressed="false" title="Inspección de avatar en primera persona">Avatar</button><button data-more aria-controls="survey-secondary" aria-expanded="false">Ajustes</button>
 <div id="survey-secondary" hidden><label class="lens">FOV <strong data-focal>72°</strong><input type="range" min="35" max="100" aria-label="Campo de visión vertical"></label>
 <label data-avatar-options hidden><span>Encuadre</span><select data-avatar-pose aria-label="Encuadre del avatar"><option value="sphere">Dos manos</option><option value="single">Una mano</option><option value="rest">Descanso (mirar abajo)</option></select></label><button data-grid aria-pressed="false">Tercios</button><button data-sun>Día exterior</button><button data-link>Copiar vista</button><output></output>
 <small>Vista limpia: un toque o H para volver. La foto se guarda sin interfaz.</small></div>
 <div class="vertical"><button aria-label="Subir">▲</button><button aria-label="Bajar">▼</button></div>`
 root.append(panel);
 new ResizeObserver(()=>{if(panel.offsetHeight)root.style.setProperty('--survey-height',panel.offsetHeight+'px')}).observe(panel);
 const overlay=document.createElement('div');overlay.id='survey-thirds';overlay.hidden=true;overlay.setAttribute('aria-hidden','true');root.append(overlay);
 const grid=panel.querySelector('[data-grid]');grid.onclick=()=>{overlay.hidden=!overlay.hidden;grid.setAttribute('aria-pressed',String(!overlay.hidden))};
 const restore=document.createElement('button');restore.id='survey-restore';restore.textContent='Mostrar controles';restore.setAttribute('aria-label','Mostrar controles del explorador');restore.hidden=true;root.append(restore)
 const more=panel.querySelector('[data-more]'),secondary=panel.querySelector('#survey-secondary');
 more.onclick=()=>{secondary.hidden=!secondary.hidden;more.setAttribute('aria-expanded',String(!secondary.hidden));more.textContent=secondary.hidden?'Ajustes':'Cerrar'};
 const avatarButton=panel.querySelector('[data-avatar]'),avatarOptions=panel.querySelector('[data-avatar-options]'),avatarChooser=panel.querySelector('[data-avatar-pose]');let avatarMode='off';
 const avatarStatus=()=>{const show=avatarMode!=='off';avatarButton.setAttribute('aria-pressed',String(show));avatarOptions.hidden=!show;root.dataset.avatarStudy=avatarMode;};
 avatarButton.onclick=()=>{avatarMode=avatarMode==='off'?avatarChooser.value:'off';avatarStatus();nudge('avatar',avatarMode);};
 avatarChooser.onchange=()=>{if(avatarMode!=='off'){avatarMode=avatarChooser.value;avatarStatus();nudge('avatar',avatarMode)}};
 function setAvatar(mode,status=''){avatarMode=mode;if(mode!=='off')avatarChooser.value=mode;avatarStatus();avatarButton.title=status==='error'?'No se pudo cargar el estudio':status==='loading'?'Cargando el estudio de avatar':status==='transitioning'?'Cambiando postura':'Inspección de avatar en primera persona';avatarButton.textContent=['loading','transitioning'].includes(status)?'Avatar…':'Avatar';}
 let tap=null;
 function setClean(on){
  const was=root.classList.contains('clean');
  root.classList.toggle('clean',on);restore.hidden=!on;tap=null;
  if(on){nudge('clean');if(document.activeElement===panel.querySelector('[data-clean]'))document.activeElement.blur()}
  else if(was&&root.classList.contains('exploring'))panel.querySelector('[data-clean]').focus({preventScroll:true});
 }
 panel.querySelector('[data-clean]').onclick=()=>setClean(true);restore.onclick=()=>setClean(false);
 // A still tap anywhere restores chrome. Looking around by dragging never does.
 root.addEventListener('pointerdown',e=>{tap=root.classList.contains('clean')&&e.isPrimary&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY}:null},true);
 root.addEventListener('pointermove',e=>{if(tap?.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>8)tap=null},true);
 root.addEventListener('pointercancel',()=>tap=null,true);
 root.addEventListener('pointerup',e=>{if(tap?.id===e.pointerId){tap=null;setClean(false)}},true);

 const list=panel.querySelector('select'),zoom=panel.querySelector('input'),out=panel.querySelector('output'),lens=panel.querySelector('[data-focal]')
 const groups=new Map();
 for(const [key,name] of [[0,'00 / Planta baja'],[1,'01 / Primera planta'],[-1,'−1 / Sótano']]){const group=document.createElement('optgroup');group.label=name;list.append(group);groups.set(key,group)}
 views.forEach(([name,,y],i)=>groups.get(y<0?-1:y>3?1:0).append(new Option(name,i)))
 list.onchange=()=>{
  if(list.value==='')return
  go([...views[list.value].slice(1),72,0,0,pose?.[8]??1])
  list.value='';list.blur()
 }
 zoom.oninput=()=>nudge('zoom',+zoom.value)
 zoom.onchange=()=>zoom.blur()
 panel.querySelectorAll('.vertical button').forEach((el,i)=>{
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);nudge('vertical',i?-1:1)}
  el.onlostpointercapture=()=>nudge('vertical',0)
 })
 let pose,timeout
 const sun=panel.querySelector("[data-sun]")
 sun.onclick=()=>nudge("sun")
 const link=panel.querySelector('[data-link]')
 link.onclick=async()=>{
  const url=location.href.split('#')[0]+'#vista='+pose.join(',')
  try{
   await navigator.clipboard.writeText(url)
   link.textContent='Copiada'
   clearTimeout(timeout);timeout=setTimeout(()=>link.textContent='Copiar vista',1500)
  }catch{window.prompt('Copia este enlace',url)}
 }
 panel.querySelector('[data-shot]').onclick=()=>capture('Veridas_'+pose.join('_')+'.png')
 function update(values){
  pose=values.map(n=>+n.toFixed(4))
  const [x,y,z,yaw,pitch,fov]=pose
  const action=pose[8]?'Día exterior':'Noche exterior'
  if(sun.textContent!==action)sun.textContent=action
  const degrees=a=>Math.round(Math.atan2(Math.sin(a),Math.cos(a))*180/Math.PI)
  const text='X '+x.toFixed(2)+'   Y '+y.toFixed(2)+'   Z '+z.toFixed(2)+'   ·   Giro '+degrees(yaw)+'°   Inclinación '+degrees(pitch)+'°   ·   '+fov+'°'
  if(out.textContent!==text)out.textContent=text
  if(+zoom.value!==fov)zoom.value=fov
  const field=Math.round(fov)+'°';if(lens.textContent!==field)lens.textContent=field
 }
 function fromURL(){
  if(!location.hash.startsWith('#vista='))return
  const a=location.hash.slice(7).split(',').map(Number)
  const limits=[[-4,39],[-3.34,6.45],[-4,26.5],[-Math.PI-.001,Math.PI+.001],[-1.55,1.55],[35,100],[0,1],[0,1]]
  if(a.length===8)a.push(1)
  limits.push([0,1])
  if(a.length===9&&a.every((n,i)=>Number.isFinite(n)&&n>=limits[i][0]&&n<=limits[i][1]))return a
 }
 return {update,fromURL,setClean,setAvatar}
}
