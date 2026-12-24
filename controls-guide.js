'use strict';
// Shared concise controls, kept separate from combat, timing and input logic.
const controlModes={
 adventure:{name:'Aventura',goal:'Explora el edificio durante la tregua. Prepárate para el apagón.',desktop:[['WASD / flechas','Moverse'],['Ratón','Mirar'],['Espacio · C · Mayús','Saltar · correr · agacharse'],['Clic / X · Q','Golpear · cambiar objeto'],['F · E','Linterna · interactuar'],['I · M','Ayuda · menú']],touch:[['Joystick','Muévete; al borde para correr'],['Arrastrar','Mirar'],['Saltar · Golpear','Acciones'],['Cambiar · Linterna','Alternar objeto y luz'],['? · Menú','Ayuda · volver'] ],short:['WASD · Ratón · Espacio para saltar · X / clic golpe · Q cambiar · F linterna','Joystick · Arrastra para mirar · Saltar / Golpear · Cambiar · Linterna']},
 survival:{name:'Supervivencia',goal:'Resiste las oleadas. Recuperas una vida cada diez bajas.',desktop:[['WASD · ratón','Moverse y mirar'],['Espacio · C · Mayús','Saltar · correr · agacharse'],['Clic / X · R','Disparar · recargar'],['F · I · M','Linterna · ayuda · menú']],touch:[['Joystick · arrastrar','Moverse y apuntar'],['Disparar · Saltar','Acciones'],['Munición','Toca el indicador para recargar'],['Linterna · ? · Menú','Luz · ayuda · volver']],short:['WASD · Ratón · X / clic disparar · R recargar · F linterna','Joystick · Arrastra · Disparar · Toca munición para recargar']},
 rescue:{name:'Rescate de rehenes',goal:'Busca a María y llévala hasta el vestíbulo. Puedes ordenarle esperar.',desktop:[['WASD · ratón','Moverse y apuntar'],['E','Sígueme / espera'],['Clic / X · R','Disparar · recargar'],['Espacio · F','Saltar · linterna'],['I · M','Ayuda · menú']],touch:[['Joystick · arrastrar','Moverse y apuntar'],['Sígueme / espera','Interactúa al acercarte a María'],['Disparar · Saltar','Acciones'],['Munición','Toca para recargar'],['Linterna · ? · Menú','Luz · ayuda · volver']],short:['Busca a María · E sígueme/espera · X / clic · R recargar · F linterna','Busca a María · Toca Sígueme / espera · Disparar · Recarga en munición']},
 fight:{name:'El club de la lucha',goal:'Alterna puños y bloquea justo antes del golpe para contraatacar.',desktop:[['W / S · A / D','Acercar/alejar · rodear'],['J · K','Puño izquierdo · derecho'],['Espacio / L','Bloquear'],['I · Escape','Ayuda · menú']],touch:[['Joystick','Acercar · alejar · rodear'],['Izq. · Der.','Alterna los puños'],['Bloquear','Mantén para defenderte'],['? · Menú','Ayuda · volver']],short:['W/S acercar · A/D rodear · J/K puños · Espacio bloquear','Joystick · Izquierda / derecha · Mantén Bloquear']},
 explore:{name:'Explorador',goal:'Recorre las tres plantas sin enemigos, cambia la cámara y guarda vistas.',desktop:[['WASD · arrastrar','Desplazarse y mirar'],['Espacio / Q','Subir / bajar'],['Mayús / Alt','Volar rápido / lento'],['L · F','Luz interior · linterna'],['H · I · M','Vista limpia · ayuda · menú']],touch:[['Joystick · arrastrar','Moverse y mirar'],['▲ / ▼','Subir / bajar'],['Panel · FOV','Cámara, luz exterior y compartir'],['Vista limpia','Oculta la interfaz; toca Mostrar controles para volver'],['? · Menú','Ayuda · volver']],short:['WASD · Arrastra · Espacio / Q altura · H vista limpia','Joystick · Arrastra · ▲ / ▼ altura · Vista limpia']}
};
function compactControlTip(mode,touch){return controlModes[mode].short[+!!touch]}
function renderControlGuide(){
 const host=document.getElementById('control-guide');host.replaceChildren();
 const e=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n};
 const label=e('label','Modo de juego'),select=e('select');select.id='control-mode';select.setAttribute('aria-label','Modo de juego');label.append(select);host.append(label);
 for(const [id,m] of Object.entries(controlModes))select.add(new Option(m.name,id));
 const content=e('div');host.append(content);
 function update(){const m=controlModes[select.value];content.replaceChildren(e('p',m.goal));const grid=e('div');grid.className='control-guide-columns';content.append(grid);
  for(const [title,entries] of [['Teclado y ratón',m.desktop],['Pantalla táctil',m.touch]]){
   const col=e('div'),dl=e('dl');col.append(e('h3',title),dl);grid.append(col);
   for(const [key,desc] of entries)dl.append(e('dt',key),e('dd',desc));
  }
 }
 select.onchange=update;update();
}
