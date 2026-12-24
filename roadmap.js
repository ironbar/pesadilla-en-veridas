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
 const count=data.groups.reduce((n,g)=>n+g.items.length,0);
 const intro=element('div',undefined,'roadmap-intro');
 intro.append(element('p',`Revisión v${data.reviewedVersion} · ${count} ${count===1?'mejora pendiente':'mejoras pendientes'}`,'roadmap-kicker'),
  element('p','Ordenadas por impacto visual, no por fecha. Es una propuesta: las mejoras aún no están implementadas.'),
  element('p','P0 · primero   /   P1 · siguiente   /   P2 · pulido posterior. Esfuerzo: S · pequeño, M · medio, L · grande.','roadmap-legend'));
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
   meta.append(element('span',item.area||'Calidad visual'),element('span',`${item.effort||'—'} · Esfuerzo`),element('span',item.evidence||'Por comprobar'));
   entry.append(meta,element('h4',item.title),element('p',item.location,'roadmap-location'));
   const details=element('dl');
   for(const [label,value] of [['Hallazgo',item.problem],['Mejora propuesta',item.improvement],['Cómo comprobarlo',item.acceptance]]){
    details.append(element('dt',label),element('dd',value));
   }
   entry.append(details);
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
 if(!count)host.append(element('p','No hay mejoras pendientes.'));
}
