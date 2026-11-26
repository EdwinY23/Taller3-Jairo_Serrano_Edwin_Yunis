'use strict';
const $=id=>document.getElementById(id);
const intl=new Intl.NumberFormat('es-CO',{maximumFractionDigits:2});
const fmt=v=>intl.format(v);
const esc=s=>String(s).replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));
let DATA=null;
let currentTopic='ruteo';
const colors=['#07988d','#377ac5','#d28b44','#9b62a8'];
function selectTopic(topic,anchor=null){
 currentTopic=topic==='transporte'?'transporte':'ruteo';
 document.querySelectorAll('.topic-page').forEach(page=>page.hidden=page.dataset.topic!==currentTopic);
 document.querySelectorAll('[data-tab]').forEach(b=>{let active=b.dataset.tab===currentTopic;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active))});
 document.querySelectorAll('.side-link').forEach(a=>a.classList.toggle('active',(a.getAttribute('href')==='\x23'+(anchor||currentTopic+'-inicio'))));
 if(anchor){const el=$(anchor);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});}
}
function setupNavigation(){
 document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{selectTopic(b.dataset.tab);history.replaceState(null,'','#'+b.dataset.tab+'-inicio');window.scrollTo({top:0,behavior:'smooth'})}));
 document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',ev=>{
   const id=a.getAttribute('href').slice(1),section=$(id);if(!section)return;
   ev.preventDefault();const page=section.closest('.topic-page');
   selectTopic(page?page.dataset.topic:currentTopic,id);
   history.replaceState(null,'','#'+id);section.scrollIntoView({behavior:'smooth',block:'start'});
   $('sidebar').classList.remove('mobile-open');$('mobile-menu').setAttribute('aria-expanded','false');
 }));
 $('mobile-menu').addEventListener('click',()=>{const show=$('sidebar').classList.toggle('mobile-open');$('mobile-menu').setAttribute('aria-expanded',String(show))});
 const hash=location.hash.slice(1);const target=$(hash);
 if(target){const page=target.closest('.topic-page');selectTopic(page?page.dataset.topic:'ruteo');}
 else selectTopic('ruteo');
}
function renderMath(){
 if(typeof window.renderMathInElement==='function'){
  window.renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'\\(',right:'\\)',display:false}],throwOnError:false});
 }
}
function setupData(d){
 const v=d.ruteo;
 if(v.nodes.length!==24||v.dist.length!==24||v.tsp.cost!==500||v.cvrp.cost!==682){throw new Error('Datos originales incompletos o inconsistentes')}
 renderDistances(v);renderClusters(v);renderTSP(v);renderCVRP(v);renderBalance(v);renderACO(v);renderSensitivity(v);renderDual(d.transporte);renderMethodBars(v);
}
function renderMethodBars(v){
 const methods=v.comparacion.filter(x=>x.metodo!=='Óptimo exacto MILP'&&!x.metodo.toLowerCase().includes('vecino'));
 const max=Math.max(500,...methods.map(x=>x.cost));
 $('metodo-barras').innerHTML=methods.map(m=>`<div class="bar-row"><span class="bar-label">${esc(m.metodo)}</span><div class="bar-track"><div class="bar-fill" style="width:${(m.cost/max*100).toFixed(1)}%;background:${m.metodo.includes('ACO')?'#d18b44':'#168f86'}"></div></div><span class="bar-value">${fmt(m.cost)}</span></div>`).join('');
}
function renderDistances(v){
 const from=$('from-node'),to=$('to-node');
 for(const select of [from,to])select.innerHTML=v.nodes.map(n=>`<option value="${n.id}">${n.id}</option>`).join('');
 from.value='0';to.value='17';
 function showDistance(){
  const i=Number(from.value),j=Number(to.value),a=v.nodes[i],b=v.nodes[j];
  $('distance-result').textContent=`Nodo ${i} → ${j}: |${a.x} − (${b.x})| + |${a.y} − (${b.y})| = ${v.dist[i][j]}`;
  document.querySelectorAll('.matrix-cell').forEach(cell=>cell.classList.toggle('selected',cell.dataset.from===String(i)&&cell.dataset.to===String(j)));
 }
 from.addEventListener('change',showDistance);to.addEventListener('change',showDistance);
 const header=v.nodes.map(n=>`<th>${n.id}</th>`).join('');
 const body=v.dist.map((row,i)=>`<tr><th>${i}</th>${row.map((cost,j)=>{
  const t=Math.min(1,cost/160),rgb=`rgb(${Math.round(248-120*t)},${Math.round(252-80*t)},${Math.round(254-50*t)})`;
  return `<td class="matrix-cell" data-from="${i}" data-to="${j}" title="Nodo ${i} → ${j}: ${cost}" style="background:${rgb}">${cost}</td>`
 }).join('')}</tr>`).join('');
 $('distance-matrix').innerHTML=`<table class="matrix-table"><thead><tr><th>↘</th>${header}</tr></thead><tbody>${body}</tbody></table>`;
 $('distance-matrix').querySelectorAll('.matrix-cell').forEach(cell=>cell.addEventListener('click',()=>{from.value=cell.dataset.from;to.value=cell.dataset.to;showDistance()}));
 showDistance();
}
function renderClusters(v){
 $('cluster-cards').innerHTML=v.clusters.map(c=>`<div class="route-entry" style="cursor:default"><strong>Cluster ${c.id} · costo ${fmt(c.cost)}</strong><div class="trail">Clientes ${c.nodes.join(' · ')}</div><div class="meter"><div style="width:${(c.capacity/250*100).toFixed(1)}%;--meter:${colors[c.id-1]}"></div></div><div class="meter-meta"><span>Carga ${c.capacity} de 250</span><span>${fmt(c.capacity/250*100)} %</span></div></div>`).join('');
}
function routeCost(v,route){return route.slice(1).reduce((acc,to,i)=>acc+v.dist[route[i]][to],0)}
function drawRouteMap(elId, v, routeDefs){
 const svg=$(elId),W=760,H=460,pad=42;
 const xs=v.nodes.map(n=>n.x),ys=v.nodes.map(n=>n.y),minx=Math.min(...xs)-5,maxx=Math.max(...xs)+5,miny=Math.min(...ys)-6,maxy=Math.max(...ys)+6;
 const tx=x=>pad+(x-minx)/(maxx-minx)*(W-2*pad),ty=y=>H-pad-(y-miny)/(maxy-miny)*(H-2*pad);
 const gridx=Array.from({length:9},(_,i)=>pad+(W-2*pad)*i/8);
 const gridy=Array.from({length:7},(_,i)=>pad+(H-2*pad)*i/6);
 const grid=gridx.map(x=>`<line x1="${x}" y1="${pad}" x2="${x}" y2="${H-pad}" stroke="#e4edf7" stroke-width="1"/>`).join('')+gridy.map(y=>`<line x1="${pad}" y1="${y}" x2="${W-pad}" y2="${y}" stroke="#e4edf7" stroke-width="1"/>`).join('');
 const selectedPaths=routeDefs.map(r=>{const coords=r.route.map(i=>`${tx(v.nodes[i].x).toFixed(2)},${ty(v.nodes[i].y).toFixed(2)}`).join(' ');return `<polyline fill="none" stroke="${r.color}" stroke-opacity="${r.opacity??.8}" stroke-width="${r.width??3}" stroke-linejoin="round" stroke-linecap="round" points="${coords}"/>`}).join('');
 const nodes=v.nodes.map(n=>{const x=tx(n.x),y=ty(n.y),isDepot=n.id===0;let color=isDepot?'#112c45':'#fff';let stroke=isDepot?'#143c56':'#265a78';return `<g><title>Nodo ${n.id}; (${n.x}, ${n.y}); demanda ${n.demanda}</title><circle cx="${x}" cy="${y}" r="${isDepot?13:10}" fill="${color}" stroke="${stroke}" stroke-width="${isDepot?1.5:1.4}"/><text class="${isDepot?'depot-label':'route-label'}" x="${x}" y="${y+3.5}" text-anchor="middle">${n.id}</text></g>`}).join('');
 svg.innerHTML=`<rect x="0" y="0" width="${W}" height="${H}" fill="#f8fbff" rx="12"/>${grid}${selectedPaths}${nodes}`;
}
function renderTSP(v){
 drawRouteMap('tsp-map',v,[{route:v.tsp.route,color:'#07988d',width:3.5}]);
 let cumulative=0;
 $('tsp-edges').innerHTML=v.tsp.route.slice(1).map((node,i)=>{const from=v.tsp.route[i],d=v.dist[from][node];cumulative+=d;return `<tr><td>${i+1}</td><td>${from}</td><td>${node}</td><td class="num">${fmt(d)}</td><td class="num"><strong>${fmt(cumulative)}</strong></td></tr>`}).join('')+`<tr class="total-row"><td colspan="3">Total de la ruta</td><td class="num">${fmt(cumulative)}</td><td class="num">${fmt(cumulative)}</td></tr>`;
 $('tsp-arcs').textContent=`Ruta de 24 arcos · costo comprobado = ${fmt(routeCost(v,v.tsp.route))}`;
}
function renderCVRP(v){
 const choices={optimo:{routes:v.cvrp.routes,cost:v.cvrp.cost},equilibrado:v.cvrp.alternativaEquilibrada};
 function draw(){
  const mode=$('cvrp-scenario').value,scenario=choices[mode]||choices.optimo;
  const chosen=$('cvrp-vehicle').value;
  const selected=chosen==='all'?scenario.routes:scenario.routes.filter(r=>r.id===Number(chosen));
  drawRouteMap('cvrp-map',v,selected.map(r=>({route:r.route,color:colors[r.id-1],width:chosen==='all'?2.7:4,opacity:.88})));
  $('cvrp-scenario-note').textContent=mode==='optimo'?
   '682 · mínimo exacto de distancia; capacidad máxima 250. La ruta 4 transporta 116 unidades.':
   '702 · propuesta factible con cargas más equilibradas. No se ha demostrado optimalidad global para el objetivo de balance.';
  $('cvrp-route-cards').innerHTML=scenario.routes.map(r=>`<button type="button" class="route-entry" data-vehicle="${r.id}"><strong style="color:${colors[r.id-1]}">Vehículo ${r.id} · distancia ${r.cost}</strong><span class="trail">${r.route.join(' → ')}</span><div class="meter"><div style="width:${(r.load/250*100).toFixed(1)}%;--meter:${colors[r.id-1]}"></div></div><div class="meter-meta"><span>Carga ${r.load} / 250</span><span>${fmt(r.load/250*100)} %</span></div></button>`).join('');
  $('cvrp-route-cards').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{$('cvrp-vehicle').value=b.dataset.vehicle;draw()}));
  document.querySelectorAll('[data-vehicle]').forEach(b=>b.classList.toggle('active',b.dataset.vehicle===chosen));
 }
 $('cvrp-scenario').addEventListener('change',()=>{$('cvrp-vehicle').value='all';draw()});
 $('cvrp-vehicle').addEventListener('change',draw);
 draw();
}
function renderBalance(v){
 const base=v.cvrp.routes, alt=v.cvrp.alternativaEquilibrada.routes;
 if(base.length!==4||alt.length!==4)throw new Error('Comparación de cargas: se esperan cuatro vehículos');
 const total=alt.reduce((sum,r)=>sum+r.load,0);
 const seen=new Set();
 for(const r of alt){
  const customers=r.route.slice(1,-1);
  if(r.route[0]!==0||r.route.at(-1)!==0||r.load>250||r.load!==customers.reduce((sum,i)=>sum+v.nodes[i].demanda,0)||r.cost!==routeCost(v,r.route))throw new Error('Escenario de equilibrio incorrecto');
  for(const i of customers){if(seen.has(i))throw new Error('Cliente duplicado en equilibrio');seen.add(i)}
 }
 if(total!==835||seen.size!==23||alt.reduce((sum,r)=>sum+r.cost,0)!==702)throw new Error('Comprobación de propuesta de equilibrio fallida');
 const range=routes=>Math.max(...routes.map(r=>r.load))-Math.min(...routes.map(r=>r.load));
 const items=[
  ['Carga media por vehículo',fmt(total/4),'835 unidades entre cuatro camiones'],
  ['Diferencia inicial de cargas',fmt(range(base)),'250 menos 116 unidades'],
  ['Diferencia con equilibrio',fmt(range(alt)),'221 menos 192 unidades'],
  ['Distancia adicional',fmt(702-682)+' · '+fmt((702-682)/682*100)+' %','702 frente al óptimo de 682']
 ];
 $('balance-kpis').innerHTML=items.map(([label,value,note])=>`<div class="card balance-stat"><div class="kpi-label">${label}</div><div class="kpi-number">${value}</div><div class="kpi-sub">${note}</div></div>`).join('');
 $('balance-table').innerHTML=base.map((r,i)=>`<tr><td><strong>Vehículo ${r.id}</strong></td><td class="num">${r.load}</td><td class="num">${fmt(r.load/250*100)} %</td><td class="num">${alt[i].load}</td><td class="num">${fmt(alt[i].load/250*100)} %</td></tr>`).join('');
 $('balance-bars').innerHTML=base.map((r,i)=>`<div class="balance-vehicle-row"><strong>Camión ${r.id}</strong><div><div class="balance-minirow"><span>Distancia mínima</span><div class="bar-track"><div class="bar-fill" style="width:${r.load/250*100}%;background:#96aabe"></div></div><span>${r.load}</span></div><div class="balance-minirow"><span>Equilibrio de carga</span><div class="bar-track"><div class="bar-fill" style="width:${alt[i].load/250*100}%;background:#0b9c8f"></div></div><span>${alt[i].load}</span></div></div></div>`).join('');
 $('balance-propuesta-total').textContent='702';
 $('balance-range').textContent=fmt(range(base))+' → '+fmt(range(alt));
 $('balance-scheme').textContent='Las rutas alternativas cubren los 23 clientes, suman '+fmt(total)+' unidades y respetan el máximo 250 en cada vehículo. Sus distancias provienen de la matriz Manhattan.';
}
function renderACO(v){
 $('pheromone-edges').innerHTML=v.finalPheromoneTop.map(([arc,tau,dist])=>`<tr><td><strong>${esc(arc)}</strong></td><td class="num">${fmt(tau)}</td><td class="num">${fmt(dist)}</td></tr>`).join('');
 $('pheromone-probs').innerHTML=v.initialProbsCluster.map(item=>`<tr><td><strong>${item.node}</strong></td><td class="num">${fmt(item.prob)} %</td></tr>`).join('');
}
function renderSensitivity(v){
 $('sensitivity-body').innerHTML=v.sensibilidad.map(s=>`<tr><td><strong>${esc(s.metodo)}</strong></td><td>${esc(s.params)}</td><td class="num">${fmt(s.mejor)}</td><td class="num">${fmt(s.promedio)}</td><td class="num">${fmt(s.desv)}</td><td class="num">${fmt(s.iter)}</td><td class="num">${fmt(s.brecha)} %</td></tr>`).join('');
}
function renderDual(t){
 const plants=['X','Y','Z'],dest=['A','B','C','D'];
 $('dual-slack-body').innerHTML=t.costo.flatMap((row,i)=>row.map((cost,j)=>`<tr><td><strong>${plants[i]} → ${dest[j]}</strong></td><td class="num">${fmt(cost)}</td><td class="num">${fmt(t.dual[i]+t.dual[3+j])}</td><td class="num">${t.holgura[i][j]===0?'<span class="tiny-badge">0</span>':fmt(t.holgura[i][j])}</td><td class="num">${fmt(t.primal[i][j])}</td></tr>`)).join('');
}
async function main(){
 setupNavigation();renderMath();
 try{
  const resp=await fetch('data/resultados.json',{cache:'no-cache'});
  if(!resp.ok)throw new Error('No se pudo acceder a data/resultados.json: HTTP '+resp.status);
  DATA=await resp.json();setupData(DATA);
 }catch(e){document.body.classList.add('error');console.error('No se pudieron inicializar las visualizaciones:',e);}
 // The contents are statically present even when data fails.
 if(location.hash){const target=$(location.hash.slice(1));if(target){const page=target.closest('.topic-page');selectTopic(page?page.dataset.topic:'ruteo',target.id)}}
}
document.addEventListener('DOMContentLoaded',main);
