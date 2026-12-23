import {resultsPanel} from './results.js'
import {timeTrial} from './ghost.mjs'
import {dashboard} from './telemetry.js'
import {lapClock,SECTORS} from './lap-clock.mjs'
import {paceNote} from './pace-notes.mjs'
import {revStart,shiftGear,slipstream} from './powertrain.mjs'
import {lobby,routes,icon} from './lobby.js'
import {setup,owned,tune,reward,level} from './garage.mjs'
import {controls as inputDevice} from './inputs.mjs'
const phone=matchMedia('(any-pointer:coarse)')
let autoGas=false,touchMode=phone.matches?1:0
try{autoGas=localStorage.getItem('baja-auto')==='1'}catch{}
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
 if(['0','1','2','3'].includes(saved)||saved==='4')quality=Number(saved)
}catch{}
let spec,trial,ghost,storage,ghostOn=true
try{storage=window.localStorage;ghostOn=storage.getItem('baja-ghost')!=='0'}catch{}
const roster=[3,6,0,1,2,4,5]
import {grid,rank,advance,levels} from './race.mjs'
let rivalsCount=3,versus=true,difficulty=0,bots=[]
import {cars,tracks,step,initial,forecast,reset,TAU,clamp,wrap} from './sim.mjs'
import {createView} from './render.js'
const $=id=>document.getElementById(id),txt=(id,v)=>{const node=$(id),text=String(v);if(node.textContent!==text)node.textContent=text}
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
let mode='home',dialog='',ti=0,ci=3,camera=0,view,s=initial(),t=routes[0],audio,enabled=true,keys={},count=0,toast='',duration=0,prev=0,lapTimer,note=null,noteAt=0
function format(v){
 if(v==null)return '--:--.---'
 let ms=Math.floor(v*1000)
 return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}
const km=d=>(d/1000).toFixed(2)+' km'
let laps=1,tour=null,replay=[],playback=0,celebrate=false
let scores={}
const scoreKey=(track=ti,car=ci,n=laps)=>track+'-'+car+(n>1?'-'+n:'')
const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)')
let spin=0,drag=null,menuTime=0,menuDirty=true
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
  const turbine=ctx.createOscillator(),valve=ctx.createGain()
  turbine.type='sine';valve.gain.value=0;turbine.connect(valve);valve.connect(vol);turbine.start()
  audio={ctx,oscs,low,vol,noise,buffer:b,turbine,valve,gear:1}
 }
 audio.ctx.resume();sound()
}
function impactSound(strength){
 if(!audio||!enabled)return
 const {ctx,vol,buffer}=audio,now=ctx.currentTime
 const knock=ctx.createOscillator(),scrape=ctx.createBufferSource()
 const envelope=ctx.createGain(),filter=ctx.createBiquadFilter()
 const hard=['car','rail','wall'].includes(s.crashKind)
 knock.frequency.setValueAtTime(hard?142:86,now)
 knock.frequency.exponentialRampToValueAtTime(38,now+.13)
 scrape.buffer=buffer
 filter.frequency.value=hard?620+strength*2150:325+strength*740
 scrape.connect(filter);filter.connect(envelope)
 knock.connect(envelope)
 if(ctx.createStereoPanner){
  const pan=ctx.createStereoPanner()
  pan.pan.value=clamp(s.crashSide,-1,1)*.84
  envelope.connect(pan);pan.connect(vol)
 }else envelope.connect(vol)
 envelope.gain.setValueAtTime(.13+strength*.88,now)
 envelope.gain.exponentialRampToValueAtTime(.001,now+.13+.24*strength)
 for(const source of [knock,scrape]){source.start(now);source.stop(now+.39)}
}
function engine(rpm,wet,gas){
 if(!audio||!enabled)return
 let now=audio.ctx.currentTime
 if(audio.gear!==s.gear&&s.v>8){
  const tap=audio.ctx.createBufferSource(),gain=audio.ctx.createGain(),filter=audio.ctx.createBiquadFilter()
  tap.buffer=audio.buffer
  filter.type='lowpass';filter.frequency.value=735
  gain.gain.setValueAtTime(.38,now);gain.gain.exponentialRampToValueAtTime(.001,now+.112)
  tap.connect(filter);filter.connect(gain);gain.connect(audio.vol);tap.start(now);tap.stop(now+.13)
 }
 audio.gear=s.gear
 audio.turbine.frequency.setTargetAtTime(s.boosting?403+rpm*711:166,now,.144)
 audio.valve.gain.setTargetAtTime(s.boosting?.067:0,now,.073)
 audio.oscs.forEach((o,i)=>o.frequency.setTargetAtTime((27+rpm*105)*[1,1.23,1.11,.91,.84,1.32,.76][ci]*[1,2.012,.497][i],now,.05))
 audio.low.frequency.setTargetAtTime(164+rpm*512+gas*246+Number(s.boosting)*461,now,.09)
 audio.noise.gain.setTargetAtTime(Math.abs(s.slip)*.51+wet*.23+s.spin*.24+Number(s.boosting)*.139+Math.abs(s.v)*.002+Number(s.off)*.11,now,.05)
}
function page(name){
 device.clear()
 mode=name;keys={}
 $('home').hidden=name!=='home'
 $('hud').hidden=$('rain').hidden=name!=='run'
 sound()
}
function on(id,fn){$(id).onclick=()=>{document.activeElement?.blur();fn()}}
function displayOptions(){
 const sizes=['Baja','Media','Alta','Ultra']
 sizes.push('Automática')
 modal('graphics','Gráficos','<p>Calidad de imagen y distancia de dibujo</p>'+sizes.map((name,i)=>'<button class="shop qualityPick" aria-pressed="'+(quality===i)+'" id="quality'+i+'">'+name+'<b>'+['Rendimiento','Equilibrada','Detalle','Máximo','Adaptativa'][i]+'</b></button>').join('')+'<p class="tip">'+(phone.matches?'Automática ajusta la nitidez, los reflejos y el alcance de la vista según el rendimiento durante la carrera.':'Si la imagen se entrecorta, baja la calidad.')+' El cambio se guarda en este navegador.</p>')
 sizes.forEach((_,i)=>on('quality'+i,()=>{
  quality=i;view?.setQuality(i);menuDirty=true
  try{localStorage.setItem('baja-quality',i)}catch{}
  close()
 }))
}
on('quality',displayOptions)
function graphicsError(e){
 console.error(e);page('home');$('loading').hidden=true
 modal('error','Gráficos 3D','<p>No se pudo iniciar la vista 3D. Abre el archivo en Chrome o Safari con WebGL 2 y aceleración gráfica disponibles.</p>')
}
function refresh(){
 menu.update()
 try{
  if(!view)view=createView($('world'),$('rain'),quality,phone.matches)
  view.select(t,ci);view.customize(setup(ci));menuDirty=true
 }catch(e){graphicsError(e)}
}
function config(){
 close();tour=null;view?.newRace();bots=[];page('home');s=initial();spin=0;refresh()
}
function select(values){
 if(values.ti!==undefined){ti=values.ti;t=routes[ti];spin=0}
 if(values.ci!==undefined)ci=values.ci
 if('ghostOn' in values){
  ghostOn=values.ghostOn
  try{storage?.setItem('baja-ghost',String(+ghostOn))}catch{}
 }
 laps=values.laps??laps;difficulty=values.difficulty??difficulty;rivalsCount=values.rivalsCount??rivalsCount
 if('ti' in values||'ci' in values)refresh()
 else menu.update()
}
function play(type){
 if(!view){refresh();if(!view)return}
 if(!owned(ci))return menu.workshop()
 versus=type!=='solo';tour=null
 if(type==='tour'){tour={stage:0,points:{}};select({ti:0})}
 start()
}
function start(){
 if(!owned(ci))return menu.workshop()
 spec=tune(ci)
 $('hud').classList.toggle('manual',spec.manual)
 close();view.customize(setup(ci));page('run');t.total=t.L*laps;replay=[];playback=0;s=initial();s.id=ci;bots=versus?grid(ci,rivalsCount):[];if(versus)s.r=-1.55;view.newRace();count=3;camera=0;duration=0;lapTimer=lapClock(t.L,laps);note=null;noteAt=0
 txt('sectorInfo','SECTOR 1/'+SECTORS);txt('splitTime','');$('splitTime').classList.remove('ahead');$('sectorBar').dataset.sector=1
 ghost=null;trial=versus?null:timeTrial(scoreKey(),t.total,storage,ghostOn)
 txt('delta','')
 txt('place',(tour?'ETAPA '+(tour.stage+1)+' · ':'')+t.name);txt('record',!versus&&trial.best?'Personal  '+format(trial.best):best()!=null?'Récord  '+format(best()):versus?levels[difficulty]+' · '+(bots.length+1)+' pilotos':'Contrarreloj');txt('notice','');motor()
 prev=performance.now()
}
function modal(type,title,html){
 device.clear();keys={};dialog=type;drag=null;menuDirty=true
 $('home').inert=$('hud').inert=true
 $('home').classList.toggle('editing',type==='garage'||type==='tune')
 $('overlay').dataset.scene=type;$('overlay').hidden=false
 $('card').innerHTML='<div class="between"><h2 id="title">'+title+'</h2><button id="x" class="mini" aria-label="Cerrar">'+icon('close')+'</button></div>'+html
 $('card').scrollTop=0;on('x',()=>type==='end'?config():close())
 $('card').focus({preventScroll:true});sound()
}
function close(){
 $('party').hidden=true;celebrate=false
 if(dialog==='end'){view.select(t,ci);view.customize(setup(ci));$('overlay').classList.remove('results')}
 dialog='';$('overlay').hidden=true;$('home').inert=$('hud').inert=false
 $('home').classList.remove('editing');keys={};menuDirty=true;prev=performance.now();sound()
}
$('overlay').onclick=e=>{if(e.target===$('overlay')&&mode==='home')close()}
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
  if(action==='service')resetCar(true)
  if(action==='up'||action==='higher')changeGear(1)
  if(action==='down'||action==='lower')changeGear(-1)
 }else if(action==='ok')play('race')
 else if(mode==='home'){
  if(action==='up'||action==='down')change(true,action==='up'?-1:1)
  if(action==='left'||action==='right')change(false,action==='left'?-1:1)
 }
})
function controls(){
 const list=[['Acelerar','W','↑'],['Frenar y reversa','S','↓'],['Girar','A','D','←','→'],['Freno de mano','Espacio'],['Impulso al acelerar','Shift'],['Marchas − / +','Q','E'],['Alternar mapa','N'],['Asistencia (+8 s)','F'],['Cambiar cámara','C'],['Mirar atrás','B'],['Volver a pista (+3 s)','R'],['Pausa y reinicio','Esc'],['Sonido','M']]
 modal('controls','Controles','<button id="touchChoice" class="go">Táctil · '+['Desactivado','Flechas','Volante'][touchMode]+'</button><p class="tip">Mando · stick izquierdo para girar, RT/R2 para acelerar, LT/L2 para frenar, A/× para derrapar, Y/△ para cámara, LB/L1 para mirar atrás, RB/R1 para impulso, cruceta ↑/↓ para cambios manuales, X/□ para volver, Select para asistencia y Start para pausa.</p>'+list.map(([v,...keys])=>'<div class="line">'+v+'<div>'+keys.map(k=>'<kbd>'+k+'</kbd>').join('')+'</div></div>').join('')+'<p class="tip">Al arrancar, intenta que la aguja esté en verde al encenderse el semáforo. Para derrapar, gira y toca Espacio. Suéltalo y gira suavemente al lado contrario. Recuperas impulso al frenar o ir a rebufo. La asistencia repara la carrocería, cambia las llantas y enfría los frenos.</p>')
 if(phone.matches||touchMode){
  $('touchChoice').insertAdjacentHTML('afterend','<button class="shop" id="autoGas"></button><p class="tip">Gira con el pulgar izquierdo y acelera con GAS. Mantén FRENO para ir en reversa. IMPULSO también acelera. Pulsa DERRAPE al girar o PISTA para regresar al camino (+3 s).</p>')
  const update=()=>{txt('autoGas','Aceleración automática · '+(autoGas?'Sí':'No'));$('autoGas').setAttribute('aria-pressed',String(autoGas))}
  update()
  on('autoGas',()=>{autoGas=!autoGas;try{localStorage.setItem('baja-auto',+autoGas)}catch{}update()})
 }
 on('touchChoice',()=>{touchMode=phone.matches?(touchMode===1?2:1):(touchMode+1)%3;try{localStorage.setItem('baja-touch',touchMode)}catch{}touchUI();controls()})
}
function pause(){
 if(dialog||mode!=='run')return
 modal('pause','Pausa','<p>'+t.name+' · '+cars[ci].name+' · '+format(s.time+s.penalty)+'</p><button class="go" id="resume">Continuar'+icon('next')+'</button><button class="link" id="service" '+(count>0?'disabled':'')+'>Asistencia en pista · +8 s</button><button class="link" id="restart">Reiniciar carrera</button><button class="link" id="quit">Cambiar coche o circuito</button><button class="link" id="quiet"></button><p class="tip">'+(touchMode?'Gira con la izquierda y usa los pedales con la derecha. VISTA cambia la cámara.':'WASD o flechas · Espacio para derrapar · Shift para impulso · R para volver (+3 s) · F para reparar y cambiar llantas (+8 s)')+'</p>')
 on('resume',close);on('service',()=>{close();resetCar(true)});on('restart',start);on('quit',config);on('quiet',toggleSound);updateQuiet()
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
 const recorded=trial?.save()
 const previous={...tour?.points}
 if(tour)results.forEach((r,j)=>tour.points[r.name]=(tour.points[r.name]||0)+[25,18,15,12,10,8,6,4][j])
 const championship=!!tour&&tour.stage===tracks.length-1
 const standings=tour?Object.entries(tour.points).sort((a,b)=>b[1]-a[1]):[]
 celebrate=position===1&&versus&&!reduceMotion.matches
 $('party').hidden=!celebrate

 const winner=results[0]
 podiumCars=results.slice(1,3).map((r,i)=>({...r,i:i+8,d:9.3,r:i?3.38:-3.38,v:0,yaw:i?.1:-.1,done:true}))
 podiumTime=0;view.newRace();view.select(t,winner.id);view.customize(winner.setup)
 $('hud').hidden=true;$('rain').hidden=true;$('overlay').classList.add('results')
 resultsPanel({s,ci,t,tour,results,standings,championship,position,prize,recorded,format,best:best(),saved,faster,modal,on,lapResults:lapTimer.results,bestLap:lapTimer.bestLap})
 on('again',()=>{if(tour)tour.points=previous;start()})
 if($('nextStage'))on('nextStage',()=>{close();ti=++tour.stage;t=routes[ti];refresh();start()})
 on('choose',config)
}
const menu=lobby({
 read:()=>({ci,ti,roster,laps,difficulty,rivalsCount,ghostOn}),
 select,play,modal,close,score:(i,j,n)=>format(scores[scoreKey(i,j,n)]),on,put:txt
})
on('keys',controls);on('showKeys',controls);on('pause',pause);on('mute',toggleSound)
on('full',async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{modal('screen','Pantalla completa',phone.matches?'<p>Gira el teléfono para jugar en horizontal. Si usas Safari, abre Compartir y selecciona Agregar a inicio.</p>':'<p>Usa Control + ⌘ + F para ampliar la ventana en tu Mac.</p>')}})
function change(track,d){
 if(track)select({ti:(ti+tracks.length+d)%tracks.length})
 else select({ci:roster[(roster.indexOf(ci)+roster.length+d)%roster.length]})
}
on('cprev',()=>change(false,-1));on('cnext',()=>change(false,1))
const inspector=$('inspect')
inspector.onpointerdown=e=>{
 if(!e.isPrimary)return
 drag={id:e.pointerId,x:e.clientX,angle:spin}
 inspector.setPointerCapture(e.pointerId)
}
inspector.onpointermove=e=>{
 if(drag?.id===e.pointerId){spin=drag.angle+(drag.x-e.clientX)*.009;menuDirty=true}
}
inspector.onlostpointercapture=()=>{drag=null}
window.addEventListener('resize',()=>{menuDirty=true})
function message(q,d=1.65){toast=q;duration=d}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 const k=e.code
 if(k==='Tab'&&dialog){
  const focusable=[...$('card').querySelectorAll('button:enabled,input:enabled,[tabindex="0"]')]
  const last=focusable.at(-1),first=focusable[0]
  if(e.shiftKey&&(document.activeElement===first||document.activeElement===$('card'))){last.focus();e.preventDefault()}
  else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault()}
  return
 }
 if(k==='Tab'||((k==='Space'||k==='Enter')&&document.activeElement.tagName==='BUTTON'))return
 if(document.activeElement.tagName==='INPUT'&&k.startsWith('Arrow'))return
 if(k.startsWith('Arrow')||k==='Space')e.preventDefault()
 if(e.repeat)return
 if(mode==='replay'){if(k==='Enter'||k==='Escape')$('skip').click();return}
 if(k==='KeyM')return toggleSound()
 if(dialog){
  if(k==='Escape')dialog==='end'?config():close()
  else if(k==='Enter'&&dialog==='pause')close()
  else if(k==='Enter'&&dialog==='end')($('nextStage')||$('again')).click()
  return
 }
 if(mode==='home'){
  if(k==='Enter')play('race')
  if(k==='KeyH')controls()
  if(k==='KeyU')menu.tuning()
  if(k==='KeyG')menu.workshop()
  if(k==='KeyT')menu.stagePicker()
  if(k==='ArrowRight'||k==='ArrowLeft')change(false,k==='ArrowRight'?1:-1)
  if(k==='ArrowUp'||k==='ArrowDown')change(true,k==='ArrowDown'?1:-1)
  return
 }
 keys[k]=true
 if(k==='Escape'||k==='KeyP')pause()
 if(k==='KeyR')resetCar()
 if(k==='KeyC')cycleView()
 if(k==='KeyE'||k==='KeyQ')changeGear(k==='KeyE'?1:-1)
 if(k==='KeyF')resetCar(true)
 if(k==='KeyN')toggleMap()
})
function changeGear(direction){
 if(!spec.manual||count>0)return
 if(!shiftGear(s,spec,direction)&&direction<0&&s.gear>1&&!s.shift)message('REDUCE LA VELOCIDAD',.78)
}
function resetCar(service=false){
 if(count>0||s.recover>0)return
 if(service&&s.damage<=.001&&s.brakeHeat<.08&&s.tyreWear<.01){
  message('COCHE EN BUEN ESTADO',1.1);return
 }
 reset(s,service)
 lapTimer.update(s)
 if(versus){
  const ghost={...s,finished:true}
  for(let j=0;j<(service?960:360);j++)advance(t,ghost,bots,difficulty,1/120)
  const lane=[0,-2.7,2.7,-5.4,5.4].find(r=>bots.every(b=>b.done||Math.abs(b.d-s.d)>6||Math.abs(b.r-r)>2.25))
  s.r=lane??0
 }
 s.recover=1.35
 view.clear();message(service?'COCHE REPARADO   +8 S':'VUELTA A PISTA   +3 S')
}
function cycleView(){camera=(camera+1)%4;message(['CÁMARA TRASERA','COFRE','CÁMARA ALTA','PILOTO'][camera])}
window.addEventListener('keyup',e=>{delete keys[e.code]})
window.addEventListener('blur',()=>{keys={};pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})

let rect
function previewRect(){
 const w=innerWidth,h=innerHeight
 const edge=id=>$(id).getBoundingClientRect()
 if(h>=w){
  if(dialog)return {x:.5,y:.21,w:.87,h:.325}
  const bottom=edge('carPick').top/h,top=document.querySelector('.mast').getBoundingClientRect().bottom/h
  return {x:.5,y:(top+bottom)*.5+.01,w:.895,h:Math.max(.134,(bottom-top)*.84)}
 }
 const left=(dialog?edge('card'):edge('stagePick')).right/w+.02
 const bottom=edge('carPick').top/h
 return {x:(.977+left)*.5,y:Math.min(.55,bottom-.219),w:.977-left,h:.427}
}
const instruments=dashboard(txt)
function signal(phase){
 if(!audio||!enabled)return
 const {ctx,vol}=audio,now=ctx.currentTime
 const beep=ctx.createOscillator(),env=ctx.createGain(),duration=phase?.155:.438
 beep.frequency.value=phase?548:1040
 beep.connect(env);env.connect(vol)
 env.gain.setValueAtTime(.48,now);env.gain.exponentialRampToValueAtTime(.003,now+duration)
 beep.start();beep.stop(now+duration)
}
function toggleMap(){
 if(view&&mode==='run'&&!dialog)message(view.toggleMap()?'VISTA LOCAL':'CIRCUITO COMPLETO',.91)
}
on('navButton',toggleMap)
function hud(weather,input,dt){
 const speed=Math.abs(s.v),gear=s.gear,rpm=s.rpm
 instruments(s,bots,count,signal)
 if(ghost&&s.time>.32){
  txt('delta',(ghost.delta>0?'+':'−')+Math.abs(ghost.delta).toFixed(2)+' s')
  $('delta').classList.toggle('ahead',ghost.delta<0)
 }
 if(lapTimer){
  txt('sectorInfo','SECTOR '+lapTimer.sector+'/'+SECTORS+(laps>1?' · V'+lapTimer.lap:''));$('sectorBar').dataset.sector=lapTimer.sector
  const last=lapTimer.last
  if(last){
   const difference=last.delta===null?'':last.delta<-.005?' · −'+Math.abs(last.delta).toFixed(2)+' s':last.delta>.005?' · +'+last.delta.toFixed(2)+' s':' · IGUAL'
   txt('splitTime','S'+last.sector+' '+format(last.duration)+difference);$('splitTime').classList.toggle('ahead',last.delta!==null&&last.delta<-.005)
  }
 }
 txt('timer',format(s.time+s.penalty));txt('speed',Math.round(speed*3.6));txt('gear',s.v<-.1?'R':gear)
 txt('conditions',(t.id===3?['Nieve compacta','Nevada','Ventisca']:t.id>=4?[t.id===5?'Noche':'Despejado','Lluvia','Neblina']:['☀  Despejado','☂  Lluvia','≋  Tormenta de arena'])[weather.type])
 txt('grip',[t.id===3?'Nieve':t.id===5?'Asfalto':'Tierra seca','Agarre bajo','Visibilidad baja'][weather.type])
 $('fill').style.width=s.d/t.total*100+'%';txt('distance',km(s.d)+' / '+km(t.total));txt('lap','Vuelta '+Math.min(laps,1+Math.floor(s.d/t.L))+'/'+laps)
 duration-=dt
 let hint=''
 if(count>0)hint=touchMode?(autoGas?'GAS AUTOMÁTICO':'MANTÉN GAS PARA SALIR'):'W / ↑  ACELERAR    ·    ESPACIO  DERRAPAR'
 else if(Math.cos(s.yaw)<0)hint=touchMode?'SENTIDO CONTRARIO · PULSA PISTA':'SENTIDO CONTRARIO  ·  R PARA VOLVER'
 else if(s.shake>.16&&s.crashKind!=='landing')hint='IMPACTO  ·  '+Math.round(s.damage*100)+' % DE DAÑO'
 else if(s.off)hint='FUERA DE PISTA'
 else if(s.air>.36)hint='SALTO   '+s.air.toFixed(1)+' M'
 else if(spec?.manual&&s.limiter&&s.gear<5)hint=touchMode?'SUBE MARCHA   +':'SUBE MARCHA   E'
 else if(Math.abs(s.slip)>.23&&speed>9)hint='DERRAPE   '+Math.round(Math.abs(s.slip)*180/Math.PI)+'°'
 else if(s.brakeHeat>.81)hint='FRENOS CALIENTES'
 else if((s.damage>.49||s.tyreWear>.71)&&s.time%9<3)hint=touchMode?'PAUSA  ·  ASISTENCIA EN PISTA':'F   ASISTENCIA EN PISTA   +8 S'
 else if(s.draft>.22)hint='REBUFO'
 txt('notice',duration>0?toast:hint)
 if(s.time>=noteAt){note=paceNote(t,s,spec);noteAt=s.time+.12}
 if(count>0||s.v<8||Math.cos(s.yaw)<0||s.recover>0)note=null
 $('turn').classList.toggle('braking',!!note?.brake)
 txt('turn',note?(note.brake?'FRENA · ':'')+note.direction+' '+note.severity+' · '+note.distance+' M'+(note.brake?' · '+note.kmh+' KM/H':''):'')
 engine(rpm,weather.wet,input.gas)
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
 if(!view)return
 if(mode==='home'){
  if(document.hidden||dialog&&!['garage','tune'].includes(dialog))return
  const still=reduceMotion.matches||!!dialog
  const interval=still?1200:phone.matches?42:32
  if(!menuDirty&&now-menuTime<interval)return
  const elapsed=Math.min(.12,(now-menuTime)*.001)
  if(menuDirty||!rect)rect=previewRect()
  menuTime=now;menuDirty=false
  view.frame(s,{wet:0,dust:0},0,true,false,elapsed,[],-1,{rect,spin,still:still||drag!==null||!!spin})
  if(!$('loading').hidden){
   $('loading').hidden=true;$('home').classList.add('live')
  }
  return
 }
 if(dialog)return
 let input={gas:+!!(keys.KeyW||keys.ArrowUp),brake:+!!(keys.KeyS||keys.ArrowDown),turn:Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft)),hand:!!keys.Space,boost:!!(keys.ShiftLeft||keys.ShiftRight||pad.boost)}
 input.gas ||= pad.gas;input.brake ||= pad.brake;input.turn ||= pad.turn;input.hand ||= pad.hand
 if(touchMode&&autoGas&&!input.brake&&!input.hand)input.gas=1
 if(count>0)revStart(s,input.gas,Math.min(count,dt))
 const green=count>0&&count<=dt
 count-=dt
 if(green&&s.launch>.67)message('¡SALIDA PERFECTA!',1.26)
 s.draft=versus?slipstream(s,bots,t.L):0
 let remain=Math.min(dt,Math.max(-count,0))
 while(remain>0&&s.d<t.total){
  let h=Math.min(1/120,remain)
  step(s,t,spec,input,h);view.hit(s)
  if(versus)advance(t,s,bots,difficulty,h)
  lapTimer.update(s)
  remain-=h
 }
 if(trial&&s.time>0)ghost=trial.update(s)
 if(s.impact){
  view.impact(s);impactSound(s.impact)
  if(!reduceMotion.matches)device.impact(s.impact)
  s.impact=0
 }
 for(const b of bots)if(b.impact){
  if(b.impact>.12&&Math.abs(b.d-s.d)<85)view.impact(b)
  b.impact=0
 }
 let weather=forecast(t,s.d)
 view.frame(s,weather,keys.KeyB||pad.back?4:camera,false,input.brake||input.hand,dt,bots,-1,{ghost})
 hud(weather,input,dt)
 if(s.d>t.total-160){
  replay.push({s:{...s},bots:bots.map(b=>({...b}))})
  if(replay.length>1000)replay.shift()
 }
 if(s.d>=t.total){
  if(reduceMotion.matches){finish();return}
  mode='replay';playback=0;$('skip').hidden=false;$('hud').hidden=true;sound()
 }
}
menu.update()
requestAnimationFrame(()=>{
 if(!view)refresh()
 prev=performance.now()
 requestAnimationFrame(loop)
})
