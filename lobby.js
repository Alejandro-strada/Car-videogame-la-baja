import {controls,compounds,settings,valueText} from './tuning.mjs'
import {tracks,cars,route} from './sim.mjs'
import {catalog,finishes,level,profile,owned,save,setup,tune} from './garage.mjs'
import {levels} from './race.mjs'

const $=id=>document.getElementById(id)
const km=d=>(d/1000).toFixed(2)+' km'
const paths={
 next:'M4 12h16m-7-7 7 7-7 7',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
 fast:'M5 5l7 7-7 7M13 5l7 7-7 7',
 cup:'M7 3h10v7a5 5 0 0 1-10 0zM7 5H2q0 7 5 7m10-7h5q0 7-5 7m-5 3v5m-5 1h10',
 keys:'M2 5h20v14H2zM6 9h.1M10 9h.1m4 0h.1m4 0h.1M6 12h.1m4 0h.1m4 0h.1m4 0h.1M8 15h8',
 full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',sound:'M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8m3-11q6 7 0 14',
 mute:'M3 9h4l6-5v16l-6-5H3zM17 10l5 5m-5 0 5-5',pause:'M9 5v14m6-14v14',close:'M5 5l14 14M19 5 5 19',
 screen:'M2 4h20v13H2zM12 17v3M8 20h8',
 garage:'M3 21V8l9-5 9 5v13m-14 0v-9h10v9M7 16h10M7 20h10',
 timer:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M9 2h6m-3 0v4m6 2 2-2m-8 8 3-4',
 adjust:'M3 6h6m4 0h8M3 18h10m4 0h4M3 12h1m4 0h13M9 4h4v4H9zM4 10h4v4H4zM13 16h4v4h-4z',
 rank:'M2 20h20M4 17V9h4v8m2 0V4h4v13m2 0v-5h4v5',
 orbit:'M8 6C-1 7-1 16 9 17m-3-4 4 4-4 4M16 6c9 1 9 10-1 11M12 3v7m0 4v1',
 gear:'M10 3h4l.7 2.1 2 .8 2-1 2.4 3.4-1.3 1.8v3.8l1.3 1.8-2.4 3.4-2-1-2 .8L14 21h-4l-.7-2.1-2-.8-2 1-2.4-3.4 1.3-1.8v-3.8L2.9 8.3l2.4-3.4 2 1 2-.8zM15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3'
}
export const icon=n=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]}"/></svg>`
export const routes=tracks.map((_,id)=>route(id))
const surfaces=['Terracería','Grava costera','Tierra roja','Nieve','Bosque','Asfalto']
const tints=['#613622','#123c4c','#64322e','#3b5675','#623449','#373063']
// Use the same arc-length samples as the physics, with the start pin at d=0.
export function outline(t){
 const xs=t.list.map(p=>p.x),zs=t.list.map(p=>p.z)
 const x=Math.min(...xs),z=Math.min(...zs),w=Math.max(...xs)-x,h=Math.max(...zs)-z
 const scale=85/Math.max(w,h)
 const coords=({x:a,z:b})=>[(50+(a-x-w/2)*scale).toFixed(1),(50+(b-z-h/2)*scale).toFixed(1)]
 const d=t.list.filter((_,i)=>i%6===0).map(p=>coords(p).join(' ')).join('L')
 const [cx,cy]=coords(t.list[0])
 return `<svg class="layout" viewBox="0 0 100 100" aria-hidden="true">
  <path d="M${d}Z" stroke="#f7f5e9" stroke-width="4.8"/>
  <circle cx="${cx}" cy="${cy}" r="5.2" fill="#ff682c" stroke="#10151b" stroke-width="1.3"/></svg>`
}
const shapes=routes.map(outline)
const carName=id=>cars[id].name+' ’'+cars[id].year%100
const group=(id,label,values,active)=>`<div class="sub">${label}</div><div class="switch" role="group" aria-label="${label}">${values.map((v,i)=>`<button id="${id+i}" aria-pressed="${i===active}">${v}</button>`).join('')}</div>`

export function lobby({read,select,play,modal,close,score,on,put}){
 const choices=document.querySelector('.choices')
 const ro=new ResizeObserver(()=>document.documentElement.style.setProperty('--choice-height',choices.offsetHeight+'px'))
 ro.observe(choices)
 function update(){
  const {ti,ci,laps,rivalsCount,difficulty}=read(),t=routes[ti],c=cars[ci]
  for(const [id,v] of Object.entries({
   level:'Nivel '+level(),credits:profile.credits.toLocaleString('es-MX')+' CR',
   lapsText:laps+(laps===1?' vuelta':' vueltas'),lengthText:km(t.L),'fieldText':(rivalsCount+1)+' pilotos',
   stage:t.name,stageLabel:'Circuito 0'+(ti+1)+' · '+t.zone.split(' · ')[0],difficultyName:levels[difficulty],
   carLabel:owned(ci)?c.country+'   /   '+c.year+'   /   '+c.motor:'Bloqueado  ·  '+c.cost+' CR',
   model:c.name,raceText:owned(ci)?'Carrera rápida':'Desbloquear'
  }))put(id,v)
  $('silhouette').innerHTML=shapes[ti]
 }
 function stagePicker(){
  const {ti}=read()
  modal('tracks','Elige <em>circuito</em>',`<div class="routes">${routes.map((t,i)=>`
   <button class="route" id="stage${i}" aria-pressed="${ti===i}" style="--tint:${tints[i]}">
    <span class="index">0${i+1} <i>${ti===i?'Actual':t.level}</i></span>
    ${shapes[i]}<strong>${t.name}</strong><small>${km(t.L)} · ${surfaces[i]}</small>
   </button>`).join('')}</div>`)
  routes.forEach((t,i)=>on('stage'+i,()=>{close();select({ti:i})}))
 }
 function carPicker(){
  const {ci,roster}=read()
  modal('cars','Elige <em>coche</em>',roster.map(i=>`<button class="shop" aria-pressed="${ci===i}" id="car${i}">${carName(i)}<b>${owned(i)?cars[i].motor:icon('lock')+' '+cars[i].cost+' CR'}</b></button>`).join(''))
  roster.forEach(i=>on('car'+i,()=>{close();select({ci:i})}))
 }
 function config(){
  const {laps,rivalsCount,difficulty,ghostOn}=read()
  modal('config','Configurar <em>carrera</em>',
   group('laps','Vueltas',['1 vuelta','3 vueltas','5 vueltas'],[1,3,5].indexOf(laps))+
   group('level','Dificultad',levels,difficulty)+group('grid','Parrilla',['3 rivales','7 rivales'],rivalsCount===7?1:0)+
   group('ghost','Tu fantasma en contrarreloj',['Oculto','Visible'],+ghostOn)+
   '<p class="tip">Compite contra tu mejor recorrido en solitario con este coche. En campeonato, los ajustes se aplican a las seis etapas.</p><button class="go" id="apply">Listo</button>')
  for(const [name,prop,values] of [['laps','laps',[1,3,5]],['level','difficulty',[0,1,2,3]],['grid','rivalsCount',[3,7]],['ghost','ghostOn',[false,true]]]){
   values.forEach((v,i)=>on(name+i,()=>{
    select({[prop]:v})
    values.forEach((_,j)=>$(name+j).setAttribute('aria-pressed',i===j))
   }))
  }
  on('apply',close)
 }
 function tour(){
  const {ci,difficulty,laps}=read()
  if(!owned(ci))return workshop()
  const list=routes.map((t,i)=>`<div class="resultRow">${shapes[i]} ${i+1} · ${t.name}<b>${km(t.L*laps)}</b></div>`).join('')
  modal('tour','Campeonato',`<p>${carName(ci)} · ${levels[difficulty]}</p>${list}
   <p class="tip">Suma puntos en seis etapas. Gana quien más tenga al final. Si vuelves al menú, dejarás el campeonato.</p>
   <button class="go" id="enterTour">Iniciar campeonato ${icon('fast')}</button>`)
  on('enterTour',()=>play('tour'))
 }
 function records(id=read().ci,n=read().laps){
  const list=routes.map((t,i)=>`<div class="resultRow">${shapes[i]} ${t.name}<b>${score(i,id,n)}</b></div>`).join('')
  modal('records','Récords <em>locales</em>',head(id)+group('length','Distancia',['1 vuelta','3 vueltas','5 vueltas'],[1,3,5].indexOf(n))+list+'<p class="tip">Mejores tiempos de este navegador por coche, circuito y distancia.</p>')
  ;[1,3,5].forEach((v,i)=>on('length'+i,()=>records(id,v)))
  cycle(id,i=>records(i,n))
 }
 function head(id){
  return `<div class="between modelHead"><button id="earlier" class="mini" aria-label="Coche anterior">${icon('left')}</button>
   <strong>${carName(id)}</strong><button class="mini" id="later" aria-label="Coche siguiente">${icon('right')}</button></div>`
 }
 function cycle(id,fn){
  const {roster}=read()
  for(const [k,d] of [['earlier',-1],['later',1]])on(k,()=>fn(roster[(roster.indexOf(id)+roster.length+d)%roster.length]))
 }
 const row=(k,text,value,disabled=false)=>`<button class="shop" id="shop${k}" ${disabled?'disabled':''}>${text}<b>${value}</b></button>`
 function workshop(){
  const {ci}=read(),g=setup(ci),car=tune(ci),price=car.cost
  let html=head(ci)+`<p class="tip">${car.desc} · ${car.motor} · ${profile.credits} CR</p>`
  const stats=[['Punta',Math.round(car.max*3.6)+' km/h',car.max/64],['Salida',car.acc.toFixed(1)+' m/s²',car.acc/13],['Agarre',Math.round(car.grip*70)+'/100',car.grip*.7]]
  html+='<div class="garageStats">'+stats.map(([k,v,b])=>`<div><small>${k}</small><b>${v}</b><i style="--bar:${Math.min(100,b*100)}%"></i></div>`).join('')+'</div>'
  if(!owned(ci)){
   html+=row('buy','Desbloquear',price+' CR',profile.credits<price)
   if(profile.credits<price)html+=`<p class="tip">Completa carreras para conseguir los ${price-profile.credits} CR que faltan.</p>`
  }else{
   for(const [k,[name,list]] of Object.entries(finishes))html+=row(k,name,list[g[k]||0]+' ›')
   html+='<div class="sub">Mejoras · '+profile.credits+' CR</div>'
   for(const [k,[name,price]] of Object.entries(catalog))html+=row(k,name,g[k]?'Instalado':price+' CR',g[k]||profile.credits<price)
  }
  modal('garage','Garaje',html+'<button class="go" id="done">Listo</button>')
  on('done',close)
  cycle(ci,id=>{select({ci:id});workshop()})
  function apply(){
   const saved=save(),scroll=$('card').scrollTop
   select({ci});workshop();$('card').scrollTop=scroll
   if(!saved)$('card').querySelector('.tip').textContent='Cambio disponible solo en esta sesión.'
  }
  if(!owned(ci))on('shopbuy',()=>{if(profile.credits>=price){profile.credits-=price;profile.owned.push(ci);apply()}})
  else{
   for(const [k,[,values]] of Object.entries(finishes))on('shop'+k,()=>{g[k]=((g[k]||0)+1)%values.length;apply()})
   for(const [k,[,price]] of Object.entries(catalog))on('shop'+k,()=>{if(!g[k]&&profile.credits>=price){profile.credits-=price;g[k]=true;apply()}})
  }
 }
 on('play',()=>play('race'));on('tour',tour);on('solo',()=>play('solo'))
 on('configure',config);on('stagePick',stagePicker);on('carInfo',carPicker)
 on('records',()=>records());on('garage',workshop);on('wallet',workshop)
 function tuning(){
  const {ci,ti}=read(),car=setup(ci),g=settings(car)
  if(!owned(ci))return workshop()
  const sliders=Object.entries(controls).map(([key,[label,min,max,,left,right]])=>`
   <label class="slider"><span>${label}<output id="out${key}" for="set${key}">${valueText(key,g[key])}</output></span>
    <input type="range" min="${min}" max="${max}" step="1" value="${g[key]}" id="set${key}">
    <small>${left}<span>${right}</span></small>
   </label>`).join('')
  modal('tune','Puesta <em>a punto</em>',`<p>${carName(ci)} · ${tracks[ti].name}</p>
    ${group('rubber','Neumáticos',compounds,g.compound)}
    ${group('box','Transmisión',['Automática','Manual · Q / E'],+g.manual)}
    ${group('assist','Control de tracción',['Libre','Asistido'],+g.tc)}
    ${sliders}<p class="tip" id="setupNote">Se guarda para este coche. Prueba la relación corta en curvas y la larga en rectas.</p>
    <div class="between" style="gap:10px"><button class="textBtn" id="factory" style="width:36%">Restablecer</button>
    <button class="go" id="done">Listo</button></div>`)
  function apply(){
   if(!save())put('setupNote','Cambios disponibles solo en esta sesión.')
  }
  for(const [name,key,values] of [['rubber','compound',[0,1,2,3]],['box','manual',[false,true]],['assist','tc',[false,true]]]){
   values.forEach((value,i)=>on(name+i,()=>{
    car[key]=value
    values.forEach((_,j)=>$(name+j).setAttribute('aria-pressed',i===j))
    apply()
   }))
  }
  for(const key of Object.keys(controls))$('set'+key).oninput=e=>{
   car[key]=Number(e.target.value)
   put('out'+key,valueText(key,car[key]))
   apply()
  }
  on('factory',()=>{Object.assign(car,settings());tuning();apply()})
  on('done',close)
 }
 on('setup',tuning)
 return {update,workshop,config,stagePicker,tuning}
}
