'use strict';
// Shared concise controls, kept separate from combat, timing and input logic.
const controlModes={
 adventure:{name:'Aventura',goal:'Explora el edificio durante la tregua. Prepárate para el apagón.',desktop:[['WASD / flechas','Moverse'],['Ratón','Mirar'],['Espacio · C · Mayús','Saltar · correr · agacharse'],['Clic / X · Q','Golpear · cambiar objeto'],['F · E','Linterna · interactuar'],['I · M','Ayuda · menú']],touch:[['Joystick','Muévete; al borde para correr'],['Arrastrar','Mirar'],['Saltar · Golpear','Acciones'],['Cambiar · Linterna','Alternar objeto y luz'],['? · Menú','Ayuda · volver'] ],short:['WASD · Ratón · Espacio para saltar · X / clic golpe · Q cambiar · F linterna','Joystick · Arrastra para mirar · Saltar / Golpear · Cambiar · Linterna']},
 survival:{name:'Supervivencia',goal:'Resiste las oleadas. Recuperas una vida cada diez bajas.',desktop:[['WASD · ratón','Moverse y mirar'],['Espacio · C · Mayús','Saltar · correr · agacharse'],['Clic / X · R','Disparar · recargar'],['F · I · M','Linterna · ayuda · menú']],touch:[['Joystick · arrastrar','Moverse y apuntar'],['Disparar · Saltar','Acciones'],['Munición','Toca el indicador para recargar'],['Linterna · ? · Menú','Luz · ayuda · volver']],short:['WASD · Ratón · X / clic disparar · R recargar · F linterna','Joystick · Arrastra · Disparar · Toca munición para recargar']},
 rescue:{name:'Rescate de rehenes',goal:'Busca a María y llévala hasta el vestíbulo. Puedes ordenarle esperar.',desktop:[['WASD · ratón','Moverse y apuntar'],['E','Sígueme / espera'],['Clic / X · R','Disparar · recargar'],['Espacio · F','Saltar · linterna'],['I · M','Ayuda · menú']],touch:[['Joystick · arrastrar','Moverse y apuntar'],['Sígueme / espera','Interactúa al acercarte a María'],['Disparar · Saltar','Acciones'],['Munición','Toca para recargar'],['Linterna · ? · Menú','Luz · ayuda · volver']],short:['Busca a María · E sígueme/espera · X / clic · R recargar · F linterna','Busca a María · Toca Sígueme / espera · Disparar · Recarga en munición']},
 fight:{name:'El club de la lucha',goal:'Alterna puños y bloquea justo antes del golpe para contraatacar.',desktop:[['W / S · A / D','Acercar/alejar · rodear'],['J · K','Puño izquierdo · derecho'],['Espacio / L','Bloquear'],['I · Escape','Ayuda · menú']],touch:[['Joystick','Acercar · alejar · rodear'],['Izq. · Der.','Alterna los puños'],['Bloquear','Mantén para defenderte'],['? · Menú','Ayuda · volver']],short:['W/S acercar · A/D rodear · J/K puños · Espacio bloquear','Joystick · Izquierda / derecha · Mantén Bloquear']},
 explore:{name:'Explorador',goal:'Recorre las tres plantas sin enemigos, cambia la cámara y guarda vistas.',desktop:[['WASD · arrastrar','Desplazarse y mirar'],['Espacio / Q','Subir / bajar'],['Mayús / Alt','Volar rápido / lento'],['L · F','Luz interior · linterna'],['H · I · M','Vista limpia · ayuda · menú']],touch:[['Joystick · arrastrar','Moverse y mirar'],['▲ / ▼','Subir / bajar'],['Panel · FOV','Cámara, luz exterior y compartir'],['Vista limpia','Oculta la interfaz; un toque sin arrastrar la recupera'],['? · Menú','Ayuda · volver']],short:['WASD · Arrastra · Espacio / Q altura · H vista limpia','Joystick · Arrastra · ▲ / ▼ altura · Vista limpia']}
};
function compactControlTip(mode,touch){return controlModes[mode].short[+!!touch]}
function renderControlGuide(){
 const host=document.getElementById('control-guide');host.replaceChildren();
 const e=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n};
 const label=e('label','Escenario'),select=e('select');select.id='control-mode';select.setAttribute('aria-label','Modo de juego');label.append(select);host.append(label);
 for(const [id,m] of Object.entries(controlModes))select.add(new Option(m.name,id));
 const goal=e('p'),tabs=e('div'),grid=e('div');goal.className='control-goal';tabs.className='input-method';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Método de entrada');grid.className='control-guide-columns';
 let device=matchMedia('(pointer:coarse)').matches?'touch':'desktop';
 host.append(goal,tabs,grid);
 const inputs=[['desktop','Teclado y ratón'],['touch','Pantalla táctil']];
 for(const [id,title] of inputs){
  const button=e('button',title);button.type='button';button.dataset.method=id;button.setAttribute('aria-controls','guide-'+id);tabs.append(button);
  button.onclick=()=>{device=id;update()};
 }
 function update(){
  const m=controlModes[select.value];goal.textContent=m.goal;grid.replaceChildren();
  for(const [id,title] of inputs){
   tabs.querySelector('[data-method='+id+']').setAttribute('aria-pressed',String(device===id));
   const col=e('div'),dl=e('dl');col.id='guide-'+id;col.hidden=id!==device;col.setAttribute('aria-label',title);col.append(dl);grid.append(col);
   for(const [key,desc] of m[id]){const dt=e('dt'),pair=e('div');for(const k of key.split(' · '))dt.append(e('kbd',k));pair.append(dt,e('dd',desc));dl.append(pair)}
  }
 }
 select.onchange=update;update();
}
// Initial tips and the ? button share a small set of real, mode-specific verbs.
// The full keyboard/touch manual remains available from the title screen.
function renderCompactControlTip(host,mode,touch){
 const tips={
  adventure:[[['WASD','Mover'],['Ratón','Mirar'],['X','Golpear'],['Q','Cambiar'],['F','Linterna']],[['Joystick','Mover'],['Arrastrar','Mirar'],['Cambiar','Objeto']]],
  survival:[[['WASD','Mover'],['Clic','Disparar'],['R','Recargar'],['F','Linterna']],[['Arrastrar','Apuntar'],['Disparar','Acción'],['Munición','Recargar']]],
  rescue:[[['E','Sígueme / espera'],['Clic','Disparar'],['R','Recargar']],[['Acércate','A María'],['Sígueme / espera','Orden'],['Munición','Recargar']]],
  fight:[[['W/S','Distancia'],['A/D','Rodear'],['J / K','Puños'],['Espacio','Bloquear']],[['Joystick','Mover'],['Izq. / Der.','Puños'],['Mantener','Bloquear']]],
  explore:[[['WASD','Volar'],['Espacio / Q','Altura'],['H','Vista limpia']],[['Arrastrar','Mirar'],['▲ / ▼','Altura'],['Vista limpia','Ocultar interfaz']]]
 };
 host.replaceChildren();host.classList.add('context-keys');host.setAttribute('aria-label',compactControlTip(mode,touch));
 for(const [key,verb] of tips[mode][touch?1:0]){
  const item=document.createElement('span'),k=document.createElement('kbd');k.textContent=key;item.append(k,' '+verb);host.append(item);
 }
}
