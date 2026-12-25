'use strict';
// Render the editorial data as text (not HTML). No gameplay or asset changes.
function renderVisualRoadmap(){
 const host=document.getElementById('visual-roadmap'), data=window.VISUAL_ROADMAP;
 const element=(tag,text,className)=>{
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  if(className)node.className=className;
  return node;
 };
 host.replaceChildren();
 if(!Array.isArray(data?.groups)){
  host.append(element('p','No se ha podido cargar el roadmap gráfico.'));
  return;
 }
 const entries=data.groups.flatMap(g=>g.items),count=entries.length;
 const review=data.visualReview, version=review?.version, assessments=review?.items||{};
 const labels={clear:'Mejora clara',partial:'Mejora parcial',unverified:'Sin verificar en hardware'};
 const totals={clear:0,partial:0,unverified:0};
 for(const row of entries){const status=assessments[row.id]?.status;if(Object.hasOwn(totals,status))totals[status]++;}
 const intro=element('div',undefined,'roadmap-intro');
 intro.append(element('p',version?`Revisión visual v${version} · ${count} elementos`:'Roadmap gráfico','roadmap-kicker'),
  element('p',version?`${totals.clear} mejoras claras · ${totals.partial} parciales · ${totals.unverified} sin verificar en hardware.`:'Aún no hay veredicto visual.','roadmap-counts'),
  element('p','Se valora lo que cambia al jugar, no el número de tareas programadas. Una mejora clara no significa que el resultado parezca una fotografía. Los tamaños móviles probados son emulados.'),
  element('p',`Prioridad P0 → P2 · Esfuerzo S / M / L. El diagnóstico original (v${data.reviewedVersion}) y la implementación histórica (v${data.completedVersion}) se conservan dentro de cada ficha.`,'roadmap-legend'));
 host.append(intro);
 // Separate from the historical graphics cards: these are acceptance criteria, not completed tasks.
 const motion=element('details',undefined,'roadmap-animations'),summary=element('summary','Animaciones v71 · Diagnóstico y pruebas');
 motion.append(summary,element('p','Criterios definidos antes de la implementación. Dictámenes de la revisión v71: pruebas en bancos neutros y Explorador; no equivalen a fotorrealismo ni a pruebas en teléfono físico.'));
 const motionResults={
  "P0 · Levantarse del suelo": [
    "Mejora clara",
    "En maniquí neutro se distingue apoyo y cambio de peso. En 552 muestras de tres anatomías y dos orientaciones, palma a ~0,9 cm durante 29–40% y suela a 0,1–0,6 cm durante 60–100%, sin deriva horizontal apreciable. Conecta con reposo; faltan contacto con mobiliario y verificación en escenas completas."
  ],
  "P0 · Parpadeo": [
    "Mejora clara",
    "Cierre del iris sin franjas oscuras en dos retratos, frontal y 3/4. Los once perfiles pasan 240 s de muestra: salto inferior a 0,30 a 120 Hz, poses iguales a 30/60/120 Hz. El párpado aún parece una textura en plano muy cercano."
  ],
  "P1 · Marcha": [
    "Mejora clara",
    "En banco neutro, deriva longitudinal nominal de tobillo 12,94/8,92/7,98 → ≈0 cm (Gonzalo/Ciego/Cocinero). Suelas sin penetración apreciable, 10,50/8,08/7,98 cm de despeje. En el menú, deriva nominal ≤2,2 cm; no se ha medido cada velocidad real."
  ],
  "P1 · Expresiones": [
    "Mejora parcial",
    "María y Eduardo separan los labios al hablar; hay pausas y fijaciones verticales/horizontales, cejas y comisuras sutiles. Falta musculatura completa y sincronía con voz; no se probó toda la escena narrativa."
  ],
  "P1 · Puertas": [
    "Mejora clara",
    "Desde el Explorador real: primer paso 69%/61% menor, frenado más gradual; 127 posiciones y umbrales de paso idénticos. La curva acelera algo para compensar el arranque, sin cambiar el tiempo."
  ],
  "P2 · Cámara y respiración": [
    "Mejora parcial",
    "Balance corporal de reposo suave en la marcha neutra. Pendiente respiración anatómica y cámara: se deja intacta para no desalinearla de los cálculos del juego."
  ]
};
 for(const [title,criterion] of [
  ['P0 · Levantarse del suelo','En v70, las manos ya quedan a más de 50 cm del suelo al 40 % de la transición. Comprobar por fases el relevo mano o antebrazo → rodilla → pie, el pie plantado sin arrastre y la llegada al reposo. Objetivo de contacto y deriva: 3 cm o menos.'],
  ['P0 · Parpadeo','El ojo cerrado deja una franja y a veces vuelve a abrirse en un fotograma. Comparar frontal y tres cuartos: ojo abierto, medio y cerrado; ningún salto de cierre de 0,3 o más por fotograma a 120 Hz.'],
  ['P1 · Marcha','El tobillo de Gonzalo deriva 12,9 cm durante medio paso. Comparar apoyos y altura de la suela en 32 fases; revisar las rodillas del Cocinero y El Ciego y el paso en el menú.'],
  ['P1 · Expresiones','Alternar fijaciones con cambios de mirada. Distinguir escucha y respuesta sin audio en dos retratos, sin deformar la identidad ni prometer sincronía labial.'],
  ['P1 · Puertas','La cortafuegos arranca a 3,485° por fotograma a 60 Hz, igual que durante el giro. Verificar arranque, frenado y cambio de sentido de las dos puertas sin alterar el paso.'],
  ['P2 · Cámara y respiración','Comprobar el balanceo al detenerse y contra una pared; revisar la respiración en las pausas, sin duplicar movimientos de cuello y tronco.']
 ]){
  motion.append(element('h3',title,'roadmap-priority'),element('p',criterion));
  const result=motionResults[title];
  const verdict=element('p',undefined,'roadmap-animation-result');
  verdict.append(element('strong',result[0]+': '),document.createTextNode(result[1]));motion.append(verdict);
 }
 host.append(motion);
 for(const group of data.groups){
  if(!group.items.length)continue;
  const block=element('div',undefined,'roadmap-group');
  const heading=element('h3',`${group.priority} · ${group.title}`);
  heading.className='roadmap-priority '+(group.priority==='P0'?'roadmap-p0':group.priority==='P1'?'roadmap-p1':'roadmap-p2');
  block.append(heading);
  const list=element('ol',undefined,'roadmap-list');
  for(const item of group.items){
   const entry=element('li',undefined,'roadmap-entry');
   if(item.id)entry.id='roadmap-'+item.id;
   const meta=element('div',undefined,'roadmap-meta');
   meta.append(element('span',item.area||'Calidad visual'),element('span',`${item.effort||'—'} · Esfuerzo`));
   const completed=['done','complete','completed'].includes(item.status);
   const outcome=assessments[item.id],status=outcome?.status;
   if(Object.hasOwn(labels,status)){
    entry.dataset.visualStatus=status;
    meta.append(element('span',labels[status],'roadmap-verdict roadmap-verdict-'+status));
   }else meta.append(element('span','Sin evaluar','roadmap-verdict'));
   entry.append(meta,element('h4',item.title),element('p',item.location,'roadmap-location'));
   if(outcome){
    const proof=element('dl',undefined,'roadmap-proof');
    proof.append(element('dt','Qué se ve'),element('dd',outcome.observed),element('dt','Qué falta'),element('dd',outcome.remaining));
    entry.append(proof);
   }
   const history=element('details',undefined,'roadmap-history'),details=element('dl');
   history.append(element('summary',`Diagnóstico e historial hasta v${data.completedVersion}`));
   details.append(element('dt','Fuente del hallazgo original'),element('dd',item.evidence||'Por comprobar'));
   for(const [label,value] of [['Hallazgo',item.problem],['Mejora propuesta',item.improvement],['Cómo comprobarlo',item.acceptance]]){
    details.append(element('dt',label),element('dd',value));
   }
   if(completed&&typeof item.implementation==='string'&&item.implementation.trim())details.append(element('dt',`Implementación descrita en v${data.completedVersion} (nota histórica)`),element('dd',item.implementation));
   history.append(details);entry.append(history);
   // Only existing in-game camera bookmarks, never arbitrary navigation.
   const view=(item.view||'').match(/^(?:index\.html)?(#vista=-?[\d.,-]+)$/);
   if(view){
    const link=element('a','Comprobar vista en el Explorador','roadmap-view');
    link.href=view[1];
    link.onclick=e=>{e.preventDefault();openRoadmapView(view[1]);};
    entry.append(link);
   }
   list.append(entry);
  }
  block.append(list);host.append(block);
 }
 if(!count)host.append(element('p','No hay elementos en el roadmap.'));
}
