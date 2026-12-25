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
