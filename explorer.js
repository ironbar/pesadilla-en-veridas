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
 panel.innerHTML=`<select aria-label="Ir a una zona"><option value="">Ir a…</option></select>
 <button data-clean aria-label="Ocultar los controles del explorador">Vista limpia</button><button data-shot>Foto</button>
 <button data-more aria-controls="survey-secondary" aria-expanded="false">Más</button>
 <div id="survey-secondary" hidden><label>FOV <input type="range" min="35" max="100" aria-label="Campo de visión vertical"></label>
 <button data-sun>Día exterior</button><button data-link>Copiar vista</button><output></output></div>
 <div class="vertical"><button aria-label="Subir">▲</button><button aria-label="Bajar">▼</button></div>`
 root.append(panel)
 const restore=document.createElement('button');restore.id='survey-restore';restore.textContent='Mostrar controles';restore.setAttribute('aria-label','Mostrar controles del explorador');restore.hidden=true;root.append(restore)
 const more=panel.querySelector('[data-more]'),secondary=panel.querySelector('#survey-secondary');
 more.onclick=()=>{secondary.hidden=!secondary.hidden;more.setAttribute('aria-expanded',String(!secondary.hidden));more.textContent=secondary.hidden?'Más':'Menos'};
 if(matchMedia('(pointer:fine)').matches)more.click();
 function setClean(on){root.classList.toggle('clean',on);restore.hidden=!on;if(on)nudge('clean')}
 panel.querySelector('[data-clean]').onclick=()=>setClean(true);restore.onclick=()=>setClean(false);

 const list=panel.querySelector('select'),zoom=panel.querySelector('input'),out=panel.querySelector('output')
 views.forEach(([name,,y],i)=>list.add(new Option((y<0?'−1':y>3?'01':'00')+' · '+name,i)))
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
 }
 function fromURL(){
  if(!location.hash.startsWith('#vista='))return
  const a=location.hash.slice(7).split(',').map(Number)
  const limits=[[-4,39],[-3.34,6.45],[-4,26.5],[-Math.PI-.001,Math.PI+.001],[-1.55,1.55],[35,100],[0,1],[0,1]]
  if(a.length===8)a.push(1)
  limits.push([0,1])
  if(a.length===9&&a.every((n,i)=>Number.isFinite(n)&&n>=limits[i][0]&&n<=limits[i][1]))return a
 }
 return {update,fromURL,setClean}
}
