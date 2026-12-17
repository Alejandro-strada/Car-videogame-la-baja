import {catalog,finishes,setup,owned,profile,save,tune,reward,level} from './garage.mjs'
import {controls as inputDevice} from './inputs.mjs'
const phone=matchMedia('(any-pointer:coarse)')
let autoGas=false,touchMode=phone.matches?1:0
try{autoGas=localStorage.getItem('baja-auto')==='1'}catch{}
function layoutStart(){
 const start=document.getElementById('start')
 if(phone.matches)document.getElementById('config').append(start)
 else document.querySelector('#config .options').before(start)
}
layoutStart()
phone.addEventListener('change',layoutStart)
try{touchMode=Number(localStorage.getItem('baja-touch')??touchMode)}catch{}
function touchUI(){
 document.body.classList.toggle('touch',!!touchMode)
 document.body.classList.toggle('wheel',touchMode===2)
}
if(phone.matches&&!touchMode)touchMode=1
touchUI()
let quality=phone.matches?4:2
try{
 const saved=localStorage.getItem('baja-quality')
 if(['0','1','2','3'].includes(saved)||(phone.matches&&saved==='4'))quality=Number(saved)
}catch{}
let spec
const roster=[3,0,1,2,4,5]
import {grid,rank,advance,levels} from './race.mjs'
let rivalsCount=3,versus=true,difficulty=0,bots=[]
import {route,cars,tracks,step,initial,forecast,reset,TAU,clamp,wrap} from './sim.mjs'
import {createView} from './render.js'
const $=id=>document.getElementById(id),txt=(id,v)=>{const node=$(id),text=String(v);if(node.textContent!==text)node.textContent=text}
const paths={next:'M4 12h16m-7-7 7 7-7 7',prev:'M20 12H4m7-7-7 7 7 7',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',cup:'M7 3h10v7a5 5 0 0 1-10 0zM7 5H2q0 7 5 7m10-7h5q0 7-5 7m-5 3v5m-5 1h10',keys:'M2 5h20v14H2zM6 9h.1M10 9h.1m4 0h.1m4 0h.1M6 12h.1m4 0h.1m4 0h.1m4 0h.1M8 15h8',full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',sound:'M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8m3-11q6 7 0 14',mute:'M3 9h4l6-5v16l-6-5H3zM17 10l5 5m-5 0 5-5',pause:'M9 5v14m6-14v14',close:'M5 5l14 14M19 5 5 19',weather:'M7 19a5 5 0 1 1 1-10 6 6 0 0 1 11 3 3.5 3.5 0 0 1 0 7Z M3 4l1 1M9 2v2m6-1-1 1'}
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[n]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
let mode='home',dialog='',ti=0,ci=3,camera=0,view,s=initial(),t=route(0),audio,enabled=true,keys={},count=0,toast='',duration=0,prev=0,split=0
function format(v){
 if(v==null)return '--:--.---'
 let ms=Math.floor(v*1000)
 return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}
const km=d=>(d/1000).toFixed(2)+' km'
let laps=1,tour=null,replay=[],playback=0,celebrate=false
let scores={}
const scoreKey=(track=ti,car=ci)=>track+'-'+car+(laps>1?'-'+laps:'')
for(const n of [1,3,5])on('l'+n,()=>{
 laps=n
 for(const i of [1,3,5])$('l'+i).setAttribute('aria-pressed',i===n)
 refresh()
})
on('tour',()=>{
 if(!owned(ci))return workshop()
 raceMenu(true);tour={stage:0,points:{}}
 ti=0;t=route(0);refresh();start()
})
try{scores=JSON.parse(localStorage.getItem('baja-salvaje-1'))||{}}catch{}
const best=()=>scores[scoreKey()]
function sound(){
 $('mute').innerHTML=icon(enabled?'sound':'mute')
 $('mute').title=enabled?'Silenciar (M)':'Activar sonido (M)'
 $('mute').setAttribute('aria-pressed',String(enabled))
 if(audio)audio.vol.gain.setTargetAtTime(enabled&&!dialog&&mode==='run'?.13:0,audio.ctx.currentTime,.05)
}
sound()
function motor(){
 if(!window.AudioContext||!enabled)return
 if(!audio){
  let ctx=new AudioContext(),vol=ctx.createGain(),low=ctx.createBiquadFilter()
  vol.gain.value=0;low.type='lowpass';low.frequency.value=450;low.connect(vol);vol.connect(ctx.destination)
  let oscs=['sawtooth','triangle','square'].map((type,i)=>{
   let osc=ctx.createOscillator(),gain=ctx.createGain()
   osc.type=type;gain.gain.value=[.41,.55,.12][i];osc.connect(gain);gain.connect(low);osc.start();return osc
  })
  let hiss=ctx.createBufferSource(),b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),noise=ctx.createGain()
  let a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  hiss.buffer=b;hiss.loop=true;noise.gain.value=0;hiss.connect(noise);noise.connect(vol);hiss.start()
  audio={ctx,oscs,low,vol,noise,buffer:b}
 }
 audio.ctx.resume();sound()
}
function impactSound(strength){
 if(!audio||!enabled)return
 const {ctx,vol,buffer}=audio,now=ctx.currentTime
 const knock=ctx.createOscillator(),scrape=ctx.createBufferSource()
 const envelope=ctx.createGain(),filter=ctx.createBiquadFilter()
 knock.frequency.setValueAtTime(135,now)
 knock.frequency.exponentialRampToValueAtTime(38,now+.13)
 scrape.buffer=buffer
 filter.frequency.value=420+strength*1500
 scrape.connect(filter);filter.connect(envelope)
 knock.connect(envelope);envelope.connect(vol)
 envelope.gain.setValueAtTime(.13+strength*.88,now)
 envelope.gain.exponentialRampToValueAtTime(.001,now+.13+.24*strength)
 for(const source of [knock,scrape]){source.start(now);source.stop(now+.39)}
}
function engine(rpm,wet,gas){
 if(!audio||!enabled)return
 let now=audio.ctx.currentTime
 audio.oscs.forEach((o,i)=>o.frequency.setTargetAtTime((27+rpm*105)*[1,1.23,1.11,.91,.84,1.32][ci]*[1,2.012,.497][i],now,.05))
 audio.low.frequency.setTargetAtTime(164+rpm*512+gas*246,now,.09)
 audio.noise.gain.setTargetAtTime(Math.abs(s.slip)*.51+wet*.23+Math.abs(s.v)*.002+Number(s.off)*.11,now,.05)
}
function page(name){
 device.clear()
 mode=name;keys={}
 $('header').hidden=name==='run';$('brand').hidden=name!=='home';$('back').hidden=name!=='config'
 $('home').hidden=name!=='home';$('shade').hidden=$('config').hidden=name!=='config'
 $('hud').hidden=name!=='run';$('rain').hidden=name!=='run';$('world').hidden=name==='home'&&!view;$('home').classList.toggle('live',!!view)
 sound()
}
function on(id,fn){$(id).onclick=()=>{document.activeElement.blur();fn()}}
function displayOptions(){
 const sizes=['Baja','Media','Alta','Ultra']
 if(phone.matches)sizes.push('Automática')
 modal('graphics','Gráficos','<p>Calidad de imagen y distancia de dibujo</p>'+sizes.map((name,i)=>'<button class="shop qualityPick" aria-pressed="'+(quality===i)+'" id="quality'+i+'">'+name+'<b>'+['Rendimiento','Equilibrada','Detalle','Máximo','Adaptativa'][i]+'</b></button>').join('')+'<p class="tip">'+(phone.matches?'Automática ajusta la nitidez, los reflejos y el alcance de la vista según el rendimiento durante la carrera.':'Si la imagen se entrecorta, baja la calidad.')+' El cambio se guarda en este navegador.</p>')
 sizes.forEach((_,i)=>on('quality'+i,()=>{
  quality=i;view?.setQuality(i)
  try{localStorage.setItem('baja-quality',i)}catch{}
  close()
 }))
}
on('quality',displayOptions)
function raceMenu(race,level=difficulty){
  versus=race;difficulty=level
  $('difficulty').hidden=!race
  $('solo').setAttribute('aria-pressed',String(!race));$('versus').setAttribute('aria-pressed',String(race))
  levels.forEach((_,i)=>$('lev'+i).setAttribute('aria-pressed',String(i===level)))
 }
 for(const [key,n] of [['few',3],['many',7]])on(key,()=>{rivalsCount=n;for(const id of ['few','many'])$(id).setAttribute('aria-pressed',id===key)})
 on('solo',()=>raceMenu(false));on('versus',()=>raceMenu(true))
 levels.forEach((_,i)=>on('lev'+i,()=>raceMenu(true,i)))
 function refresh(){
 for(const [id,v] of Object.entries({stageLabel:'Circuito   /   0'+(ti+1)+' de 0'+tracks.length,stage:t.name,stageMeta:t.zone+'  ·  '+km(t.L),carLabel:'Coche   /   0'+(roster.indexOf(ci)+1)+' de 06',model:cars[ci].name+' ’'+cars[ci].year%100,modelMeta:cars[ci].country+'  ·  '+cars[ci].motor+'  ·  '+cars[ci].desc,best:format(best())}))txt(id,v)

 try{
  if(!view)view=createView($('world'),$('rain'),quality,phone.matches)
  view.select(t,ci);view.customize(setup(ci))
  $('garage').textContent='Garaje · Nivel '+level()+' · '+profile.credits+' CR'
  $('start').innerHTML=(owned(ci)?'Iniciar carrera':'Desbloquear · '+cars[ci].cost+' CR')+icon('next')
 }catch(e){
  console.error(e);page('home');modal('error','Gráficos 3D','<p>No se pudo iniciar la vista 3D. Abre el archivo en Chrome o Safari con WebGL 2 y aceleración gráfica disponibles.</p>')
 }
}
function config(){document.querySelector("#config main").scrollTop=0;tour=null;view?.newRace();bots=[];close();page('config');s=initial();refresh()}
function workshop(){
 const g=setup(ci),price=cars[ci].cost
 const button=(k,label,value,disabled=false)=>'<button class="shop" id="shop'+k+'" '+(disabled?'disabled':'')+'>'+label+'<b>'+value+'</b></button>'
 let html='<p class="tip">'+cars[ci].name+' · Nivel '+level()+' · '+profile.xp+' XP · '+profile.credits+' CR</p>'
 if(!owned(ci))html+=button('buy','Desbloquear',price+' CR',profile.credits<price)
 else{
  for(const [k,[label,values]] of Object.entries(finishes))html+=button(k,label,values[g[k]||0]+' ›')
  for(const [k,[label,cost]] of Object.entries(catalog))html+=button(k,label,g[k]?'Instalado':cost+' CR',g[k]||profile.credits<cost)
 }
 modal('garage','Garaje',html+'<button id="done" class="go">Ver coche →</button>')
 on('done',()=>{close();refresh()})
 function apply(){save();view.customize(g);workshop()}
 if(!owned(ci))on('shopbuy',()=>{if(profile.credits>=price){profile.credits-=price;profile.owned.push(ci);apply()}})
 else{
  for(const [k,[,values]] of Object.entries(finishes))on('shop'+k,()=>{g[k]=((g[k]||0)+1)%values.length;apply()})
  for(const [k,[,cost]] of Object.entries(catalog))on('shop'+k,()=>{if(!g[k]&&profile.credits>=cost){profile.credits-=cost;g[k]=true;apply()}})
 }
}
on('garage',workshop)
function start(){
 if(!owned(ci))return workshop()
 spec=tune(ci)
 close();view.customize(setup(ci));page('run');t.total=t.L*laps;replay=[];playback=0;s=initial();s.id=ci;bots=versus?grid(ci,rivalsCount):[];if(versus)s.r=-1.55;view.newRace();count=3;camera=0;duration=0;split=0
 txt('place',(tour?'ETAPA '+(tour.stage+1)+' · ':'')+t.name);txt('record','Récord  '+format(best()));txt('notice','');motor()
 prev=performance.now()
}
function modal(type,title,html){
 device.clear();keys={};dialog=type;$('overlay').hidden=false
 $('card').innerHTML='<div class="between"><h2>'+title+'</h2><button id="x" class="mini" aria-label="Cerrar">'+icon('close')+'</button></div>'+html
 $('card').scrollTop=0;on('x',()=>type==='end'?config():close());sound()
}
function close(){
 $('party').hidden=true;celebrate=false
 if(dialog==='end'){view.select(t,ci);view.customize(setup(ci));$('overlay').classList.remove('results')}
 dialog='';$('overlay').hidden=true;keys={};prev=performance.now();sound()
}
const device=inputDevice(action=>{
 if(mode==='replay'){if(action==='ok')$('skip').click();return}
 if(dialog){
  if(action==='cancel')$('x').click()
  if(action==='ok'||action==='pause'){
   if(dialog==='pause')$('resume').click()
   else if(dialog==='end')($('nextStage')||$('again')).click()
  }
  return
 }
 if(mode==='run'){
  if(action==='pause')pause()
  if(action==='reset')resetCar()
  if(action==='camera')cycleView()
 }else if(action==='ok')mode==='home'?config():start()
 else if(mode==='config'){
  if(action==='up'||action==='down')change(true,action==='up'?-1:1)
  if(action==='left'||action==='right')change(false,action==='left'?-1:1)
 }
})
function controls(){
 const list=[['Acelerar','W','↑'],['Frenar y reversa','S','↓'],['Girar','A','D','←','→'],['Freno de mano','Espacio'],['Cambiar cámara','C'],['Mirar atrás','B'],['Volver a pista (+3 s)','R'],['Pausa y reinicio','Esc'],['Sonido','M']]
 modal('controls','Controles','<button id="touchChoice" class="go">Táctil · '+['Desactivado','Flechas','Volante'][touchMode]+'</button><p class="tip">Mando · stick izquierdo para girar, RT/R2 para acelerar, LT/L2 para frenar, A/× para derrapar, Y/△ para cámara, LB/L1 para mirar atrás, X/□ para volver y Start para pausa.</p>'+list.map(([v,...keys])=>'<div class="line">'+v+'<div>'+keys.map(k=>'<kbd>'+k+'</kbd>').join('')+'</div></div>').join('')+'<p class="tip">Para derrapar, gira y toca Espacio al entrar en la curva. Suéltalo y gira suavemente al lado contrario. En lluvia, frena antes.</p>')
 if(phone.matches||touchMode){
  $('touchChoice').insertAdjacentHTML('afterend','<button class="shop" id="autoGas"></button><p class="tip">Gira con el pulgar izquierdo y acelera con GAS. Mantén FRENO para ir en reversa. Pulsa DERRAPE al girar o PISTA para regresar al camino (+3 s).</p>')
  const update=()=>{txt('autoGas','Aceleración automática · '+(autoGas?'Sí':'No'));$('autoGas').setAttribute('aria-pressed',String(autoGas))}
  update()
  on('autoGas',()=>{autoGas=!autoGas;try{localStorage.setItem('baja-auto',+autoGas)}catch{}update()})
 }
 on('touchChoice',()=>{touchMode=phone.matches?(touchMode===1?2:1):(touchMode+1)%3;try{localStorage.setItem('baja-touch',touchMode)}catch{}touchUI();controls()})
}
function records(){
 modal('records','Récords · '+laps+(laps>1?' vueltas':' vuelta'),tracks.map((v,i)=>'<div class="caption" style="margin:2.8vh 0 .4vh">'+v.name+'</div>'+cars.map((c,j)=>'<div class="line">'+c.name+'<span>'+format(scores[scoreKey(i,j)])+'</span></div>').join('')).join(''))
}
function pause(){
 if(dialog||mode!=='run')return
 modal('pause','Pausa','<p>'+t.name+' · '+cars[ci].name+' · '+format(s.time+s.penalty)+'</p><button class="go" id="resume">Continuar'+icon('next')+'</button><button class="link" id="restart">Reiniciar carrera</button><button class="link" id="quit">Cambiar coche o circuito</button><button class="link" id="quiet"></button><p class="tip">'+(touchMode?'Gira con la izquierda y usa los pedales con la derecha. VISTA cambia la cámara.':'WASD o flechas para manejar · Espacio para derrapar · C para la cámara · R para volver a pista (+3 s)')+'</p>')
 on('resume',close);on('restart',start);on('quit',config);on('quiet',toggleSound);updateQuiet()
}
function updateQuiet(){if(dialog==='pause')txt('quiet',enabled?'Silenciar':'Activar sonido')}
function toggleSound(){enabled=!enabled;if(enabled&&mode==='run')motor();sound();updateQuiet()}
let podiumTime=0,podiumCars=[]
function finish(){
 let time=s.time+s.penalty,faster=best()==null||best()>time,saved=true
 if(faster){scores[scoreKey()]=time;try{localStorage.setItem('baja-salvaje-1',JSON.stringify(scores))}catch{saved=false}}
 // Resolve each unfinished car with the same pace model, without inventing times.
 const ghost={...s,d:-500,finished:true}
 for(let j=0;j<60000&&bots.some(b=>!b.done);j++)advance(t,ghost,bots,difficulty,1/30)
 const results=[{name:'Tú',time,id:ci,setup:setup(ci)},...bots].sort((a,b)=>a.time-b.time)
 const position=results.findIndex(r=>r.name==='Tú')+1
 const prize=reward(position,laps,versus?difficulty:0,s.drift)
 const earnings='<p class="tip">+'+prize.xp+' XP · +'+prize.credits+' CR · Nivel '+level()+(prize.saved?'':' · Solo sesión')+'</p>'
 const previous={...tour?.points}
 if(tour)results.forEach((r,j)=>tour.points[r.name]=(tour.points[r.name]||0)+[25,18,15,12,10,8,6,4][j])
 const championship=!!tour&&tour.stage===tracks.length-1
 const standings=tour?Object.entries(tour.points).sort((a,b)=>b[1]-a[1]):[]
 const table=versus?'<div class="podium">'+[1,0,2].map(j=>'<div>'+(j+1)+'º '+results[j].name+'</div>').join('')+'</div>'+results.map((r,j)=>'<div class="standing '+(r.name==='Tú'?'me':'')+'"><span>'+(j+1)+' · '+r.name+'</span><span>'+format(r.time)+(j?'  +'+(r.time-results[0].time).toFixed(2):'')+'</span></div>').join(''):''
 const cup=tour?'<p class="tip">'+(championship?'Campeón · '+standings[0][0]:'Campeonato · '+(tour.stage+1)+'/6')+'</p>'+standings.map(([name,n])=>'<div class="standing">'+name+'<b>'+n+' pts</b></div>').join('')+(championship?'':'<button id="nextStage" class="go">Siguiente etapa →</button>'):''
 celebrate=position===1&&versus
 $('party').hidden=!celebrate

 const first=position===1?null:bots.filter(b=>b.done).sort((a,b)=>a.time-b.time)[0]
 const winner=first?.id??ci
 podiumCars=results.slice(1,3).map((r,i)=>({...r,i:i+8,d:8.8,r:i?3:-3,v:0,yaw:0,done:true}))
 podiumTime=0;view.newRace();view.select(t,winner);view.customize(first?{}:setup(ci))
 $('hud').hidden=true;$('rain').hidden=true;$('overlay').classList.add('results')
 const podium='<div class="winner"><small>'+(first?'Ganó '+first.name:versus?'Tu coche ganó':'Tu coche')+'</small>'+cars[winner].name+' <strong>’'+cars[winner].year%100+'</strong></div>'
 modal('end',versus?(position===1?'¡Victoria!':'Puesto '+position+' de '+(bots.length+1)):'¡Meta!',podium+earnings+table+cup+'<div class="caption">'+t.name+' · '+cars[ci].name+'</div><h2>'+format(time)+'</h2><p class="tip">'+(faster?'Nuevo récord personal':'Mejor tiempo · '+format(best()))+'</p>'+(!saved?'<p>Récord disponible solo en esta sesión.</p>':'')+'<div class="line">Penalización <b>+'+s.penalty+' s</b></div><div class="line">Velocidad máxima <b>'+Math.round(s.peak*3.6)+' km/h</b></div><div class="line">En derrape <b>'+Math.floor(s.drift)+' m</b></div><button class="go" id="again">Repetir'+icon('next')+'</button><button class="link" id="choose">Cambiar coche o circuito</button>')
 on('again',()=>{if(tour)tour.points=previous;start()})
 if($('nextStage'))on('nextStage',()=>{close();ti=++tour.stage;t=route(ti);refresh();start()})
 on('choose',config)
}
on('play',config);on('start',start);on('back',()=>page('home'));on('keys',controls);on('showKeys',controls);on('records',records);on('pause',pause);on('mute',toggleSound)
on('full',async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{modal('screen','Pantalla completa',phone.matches?'<p>Gira el teléfono para jugar en horizontal. Si usas Safari, abre Compartir y selecciona Agregar a inicio.</p>':'<p>Usa Control + ⌘ + F para ampliar la ventana en tu Mac.</p>')}})
function change(track,d){if(track){ti=(ti+tracks.length+d)%tracks.length;t=route(ti)}else ci=roster[(roster.indexOf(ci)+6+d)%6];refresh()}
for(let i of ['t','c'])for(let d of [-1,1])on(i+(d<0?'prev':'next'),()=>change(i==='t',d))
function message(q,d=1.65){toast=q;duration=d}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 const k=e.code
 if(k==='Tab'||((k==='Space'||k==='Enter')&&document.activeElement.tagName==='BUTTON'))return
 if(k.startsWith('Arrow')||k==='Space')e.preventDefault()
 if(e.repeat)return
 if(mode==='replay'){if(k==='Enter'||k==='Escape')$('skip').click();return}
 if(k==='KeyM')return toggleSound()
 if(dialog){
  if(k==='Escape')dialog==='end'?config():close()
  else if(k==='Enter'&&dialog==='pause')close()
  else if(k==='Enter'&&dialog==='end')$('again').click()
  return
 }
 if(mode==='home'){if(k==='Enter')config();return}
 if(mode==='config'){
  if(k==='Escape')page('home')
  if(k==='Enter')start()
  if(k==='ArrowRight'||k==='ArrowLeft')change(false,k==='ArrowRight'?1:-1)
  if(k==='ArrowUp'||k==='ArrowDown')change(true,k==='ArrowDown'?1:-1)
  return
 }
 keys[k]=true
 if(k==='Escape'||k==='KeyP')pause()
 if(k==='KeyR')resetCar()
 if(k==='KeyC')cycleView()
})
function resetCar(){
 if(count<=0){reset(s);if(versus)for(let j=0;j<360;j++)advance(t,{...s,finished:true},bots,difficulty,1/120);view.clear();message('VUELTA A PISTA   +3 S')}
}
function cycleView(){camera=(camera+1)%4;message(['CÁMARA TRASERA','COFRE','CÁMARA ALTA','PILOTO'][camera])}
window.addEventListener('keyup',e=>{delete keys[e.code]})
window.addEventListener('blur',()=>{keys={};pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})

let lastTick=-1
function dial(rev){
 const tick=Math.floor(rev*55)
 if(tick===lastTick)return
 lastTick=tick
 let g=$('rpm').getContext('2d');g.clearRect(0,0,420,420)
 let b=g.createRadialGradient(210,210,23,210,210,194);b.addColorStop(0,'#12171a55');b.addColorStop(1,'#101518bc')
 g.beginPath();g.arc(210,210,190,0,TAU);g.fillStyle=b;g.fill()
 for(let i=0;i<55;i++){
  let a=TAU*(.392+i*.716/54)
  g.strokeStyle=i/55<=rev?(i>43?'#ff4f22':'#ffb226'):'#ffffff66';g.lineWidth=8
  g.beginPath();g.arc(210,210,186,a,a+.059);g.stroke()
  if(i%3===0){
   g.beginPath();g.moveTo(210+Math.cos(a)*171,210+Math.sin(a)*171)
   g.lineTo(210+Math.cos(a)*155,210+Math.sin(a)*155);g.lineWidth=3;g.strokeStyle='#fff';g.stroke()
  }
 }
}
function hud(weather,input,dt){
 const speed=Math.abs(s.v),gear=s.gear,rpm=.17+.81*clamp(speed/[0,14,24,34,44,55][gear])
 txt('ranking',versus?'POS. '+rank(s,bots)+' / '+(bots.length+1)+' · '+levels[difficulty]:'Contrarreloj')
 txt('count',count>0?Math.ceil(count):count>-.74?'¡YA!':'')
 txt('timer',format(s.time+s.penalty));txt('speed',Math.round(speed*3.6));txt('gear',s.v<-.1?'R':gear)
 txt('conditions',(t.id===3?['Nieve compacta','Nevada','Ventisca']:t.id>=4?[t.id===5?'Noche':'Despejado','Lluvia','Neblina']:['☀  Despejado','☂  Lluvia','≋  Tormenta de arena'])[weather.type])
 txt('grip',[t.id===3?'Nieve':t.id===5?'Asfalto':'Tierra seca','Agarre bajo','Visibilidad baja'][weather.type]+(s.damage?' · Daño '+Math.round(s.damage*100)+'%':''))
 $('fill').style.width=s.d/t.total*100+'%';txt('distance',km(s.d)+' / '+km(t.total));txt('lap','Vuelta '+Math.min(laps,1+Math.floor(s.d/t.L))+'/'+laps)
 duration-=dt
 txt('notice',duration>0?toast:count>0?(touchMode?(autoGas?'GAS AUTOMÁTICO':'MANTÉN GAS PARA SALIR'):'W / ↑  ACELERAR    ·    ESPACIO  DERRAPAR'):Math.cos(s.yaw)<0?touchMode?'SENTIDO CONTRARIO · PULSA PISTA':'SENTIDO CONTRARIO  ·  R PARA VOLVER':s.off?'FUERA DE PISTA':Math.abs(s.slip)>.23&&speed>9?'DERRAPE   '+Math.round(Math.abs(s.slip)*180/Math.PI)+'°':'')
 let warning=''
 if(speed>10&&s.v>0&&Math.cos(s.yaw)>0){
  for(let ahead=15;ahead<Math.min(speed*3+15,t.total-s.d);ahead+=5){
   let k=wrap(t.at(s.d+ahead+14).a-t.at(s.d+ahead-14).a)
   if(Math.abs(k)>.31){
    warning=(speed*speed*Math.abs(k)/28>14?'FRENA · ':'')+(k<0?'↰  IZQUIERDA':'↱  DERECHA')+'   ·   '+ahead+' M'
    break
   }
  }
 }
 txt('turn',warning)
 dial(rpm);engine(rpm,weather.wet,input.gas)
}
on('skip',()=>{if(mode==='replay'){mode='run';$('skip').hidden=true;finish()}})
function confetti(time){
 const c=$('party'),g=c.getContext('2d')
 c.width=innerWidth;c.height=innerHeight
 for(let j=0;j<135;j++){
  g.save();g.translate(c.width*(.43+.56*((j*71%137)/137)) + 58*Math.sin(time*2+j),c.height*(time*(.27+j%6*.045)-(j*19%97)/97))
  g.rotate(j+time*4);g.fillStyle=['#ffd566','#ff6b23','#fff4dc'][j%3];g.fillRect(-3,-6,6,12);g.restore()
 }
}
function loop(now){
 requestAnimationFrame(loop)
 const pad=device.poll()
 let dt=Math.min(.12,Math.max(0,(now-prev)*.001));prev=now
 if(mode==='replay'){
  playback+=dt
  const target=s.time-1.45+playback*.5
  const f=replay.find(f=>f.s.time>=target)??replay.at(-1)
  view.frame(f.s,forecast(t,f.s.d),2,false,false,dt*.5,f.bots)
  if(playback>=2.9)$('skip').click()
  return
 }
 if(dialog==='end'){
  if(celebrate&&podiumTime<8)confetti(podiumTime)
  podiumTime+=dt;view.frame({...initial(),d:12},{wet:0,dust:.09},0,true,false,dt,podiumCars,podiumTime);return
 }
 if(dialog||!view)return
 if(mode==='config'||mode==='home'){view.frame(s,{wet:0,dust:0},0,true,false,dt);return}
 let input={gas:+!!(keys.KeyW||keys.ArrowUp),brake:+!!(keys.KeyS||keys.ArrowDown),turn:Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft)),hand:!!keys.Space}
 input.gas ||= pad.gas;input.brake ||= pad.brake;input.turn ||= pad.turn;input.hand ||= pad.hand
 if(touchMode&&autoGas&&!input.brake&&!input.hand)input.gas=1
 count-=dt
 let remain=Math.min(dt,Math.max(-count,0))
 while(remain>0&&s.d<t.total){
  let h=Math.min(1/120,remain)
  step(s,t,spec,input,h);view.hit({...s,d:s.d%t.L})
  if(versus)advance(t,s,bots,difficulty,h)
  remain-=h
 }
 if(s.impact){impactSound(s.impact);s.impact=0}
 const stage=Math.floor(s.d/t.total*4)
 if(stage>split&&stage<4){split=stage;message('PARCIAL '+stage+'   ·   '+format(s.time+s.penalty))}
 let weather=forecast(t,s.d)
 view.frame(s,weather,keys.KeyB||pad.back?4:camera,false,input.brake||input.hand,dt,bots)
 hud(weather,input,dt)
 if(s.d>t.total-160){
  replay.push({s:{...s},bots:bots.map(b=>({...b}))})
  if(replay.length>1000)replay.shift()
 }
 if(s.d>=t.total){
  mode='replay';playback=0;$('skip').hidden=false;$('hud').hidden=true;sound()
 }
}
requestAnimationFrame(loop)
