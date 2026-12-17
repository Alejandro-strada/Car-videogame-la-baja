import {grid,rank,advance,levels} from './race.mjs'
let versus=true,difficulty=0,bots=[]
import {route,cars,tracks,step,initial,forecast,reset,TAU,clamp,wrap} from './sim.mjs'
import {createView} from './render.js'
const $=id=>document.getElementById(id),txt=(id,v)=>$(id).textContent=v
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
let scores={}
try{scores=JSON.parse(localStorage.getItem('baja-salvaje-1'))||{}}catch{}
const best=()=>scores[ti+'-'+ci]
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
  audio={ctx,oscs,low,vol,noise}
 }
 audio.ctx.resume();sound()
}
function engine(rpm,wet,gas){
 if(!audio||!enabled)return
 let now=audio.ctx.currentTime
 audio.oscs.forEach((o,i)=>o.frequency.setTargetAtTime((27+rpm*105)*[1,1.23,1.11,.91][ci]*[1,2.012,.497][i],now,.05))
 audio.low.frequency.setTargetAtTime(164+rpm*512+gas*246,now,.09)
 audio.noise.gain.setTargetAtTime(Math.abs(s.slip)*.51+wet*.23+Math.abs(s.v)*.002+Number(s.off)*.11,now,.05)
}
function page(name){
 mode=name;keys={}
 $('header').hidden=name==='run';$('brand').hidden=name!=='home';$('back').hidden=name!=='config'
 $('home').hidden=name!=='home';$('shade').hidden=$('config').hidden=name!=='config'
 $('hud').hidden=name!=='run';$('rain').hidden=name!=='run';$('world').hidden=name==='home'
 sound()
}
function on(id,fn){$(id).onclick=()=>{document.activeElement.blur();fn()}}
function raceMenu(race,level=difficulty){
  versus=race;difficulty=level
  $('difficulty').hidden=!race
  $('solo').setAttribute('aria-pressed',String(!race));$('versus').setAttribute('aria-pressed',String(race))
  levels.forEach((_,i)=>$('lev'+i).setAttribute('aria-pressed',String(i===level)))
 }
 on('solo',()=>raceMenu(false));on('versus',()=>raceMenu(true))
 levels.forEach((_,i)=>on('lev'+i,()=>raceMenu(true,i)))
 function refresh(){
 for(const [id,v] of Object.entries({stageLabel:'Circuito   /   0'+(ti+1)+' de 03',stage:t.name,stageMeta:t.zone+'  ·  '+km(t.L),carLabel:'Coche   /   0'+((ci+1)%4+1)+' de 04',model:cars[ci].name+' ’'+cars[ci].year%100,modelMeta:cars[ci].country+'  ·  '+cars[ci].motor+'  ·  '+cars[ci].desc,best:format(best())}))txt(id,v)
 map(true)
 try{
  if(!view)view=createView($('world'),$('rain'))
  view.select(t,ci)
 }catch(e){
  console.error(e);page('home');modal('error','Gráficos 3D','<p>No se pudo iniciar la vista 3D. Abre el archivo en Chrome o Safari con WebGL 2 y aceleración gráfica disponibles.</p>')
 }
}
function config(){view?.newRace();bots=[];close();page('config');s=initial();refresh()}
function start(){
 close();page('run');s=initial();bots=versus?grid(ci):[];if(versus)s.r=-1.55;view.newRace();count=3;camera=0;duration=0;split=0
 txt('place',t.name);txt('record','Récord  '+format(best()));txt('notice','');motor()
 prev=performance.now()
}
function modal(type,title,html){
 keys={};dialog=type;$('overlay').hidden=false
 $('card').innerHTML='<div class="between"><h2>'+title+'</h2><button id="x" class="mini" aria-label="Cerrar">'+icon('close')+'</button></div>'+html
 on('x',()=>type==='end'?config():close());sound()
}
function close(){
 dialog='';$('overlay').hidden=true;keys={};prev=performance.now();sound()
}
function controls(){
 const list=[['Acelerar','W','↑'],['Frenar y reversa','S','↓'],['Girar','A','D','←','→'],['Freno de mano','Espacio'],['Cambiar cámara','C'],['Volver a pista (+3 s)','R'],['Pausa y reinicio','Esc'],['Sonido','M']]
 modal('controls','Controles',list.map(([v,...keys])=>'<div class="line">'+v+'<div>'+keys.map(k=>'<kbd>'+k+'</kbd>').join('')+'</div></div>').join('')+'<p class="tip">Para derrapar, gira y toca Espacio al entrar en la curva. Suéltalo y gira suavemente al lado contrario. En lluvia, frena antes.</p>')
}
function records(){
 modal('records','Récords',tracks.map((v,i)=>'<div class="caption" style="margin:2.8vh 0 .4vh">'+v.name+'</div>'+cars.map((c,j)=>'<div class="line">'+c.name+'<span>'+format(scores[i+'-'+j])+'</span></div>').join('')).join(''))
}
function pause(){
 if(dialog||mode!=='run')return
 modal('pause','Pausa','<p>'+t.name+' · '+cars[ci].name+' · '+format(s.time+s.penalty)+'</p><button class="go" id="resume">Continuar'+icon('next')+'</button><button class="link" id="restart">Reiniciar carrera</button><button class="link" id="quit">Cambiar coche o circuito</button><button class="link" id="quiet"></button><p class="tip">WASD o flechas para manejar · Espacio para derrapar · C para la cámara · R para volver a pista (+3 s)</p>')
 on('resume',close);on('restart',start);on('quit',config);on('quiet',toggleSound);updateQuiet()
}
function updateQuiet(){if(dialog==='pause')txt('quiet',enabled?'Silenciar':'Activar sonido')}
function toggleSound(){enabled=!enabled;if(enabled&&mode==='run')motor();sound();updateQuiet()}
function finish(){
 let time=s.time+s.penalty,faster=best()==null||best()>time,saved=true
 if(faster){scores[ti+'-'+ci]=time;try{localStorage.setItem('baja-salvaje-1',JSON.stringify(scores))}catch{saved=false}}
 const position=rank(s,bots)
 modal('end',versus?(position===1?'¡Victoria!':'Puesto '+position+' de 4'):'¡Meta!',(versus?'<p>Carrera · '+levels[difficulty]+' · 3 rivales</p>':'')+'<div class="caption">'+t.name+' · '+cars[ci].name+'</div><h2>'+format(time)+'</h2><p class="tip">'+(faster?'Nuevo récord personal':'Mejor tiempo · '+format(best()))+'</p>'+(!saved?'<p>Récord disponible solo en esta sesión.</p>':'')+'<div class="line">Penalización <b>+'+s.penalty+' s</b></div><div class="line">Velocidad máxima <b>'+Math.round(s.peak*3.6)+' km/h</b></div><div class="line">En derrape <b>'+Math.floor(s.drift)+' m</b></div><button class="go" id="again">Repetir'+icon('next')+'</button><button class="link" id="choose">Cambiar coche o circuito</button>')
 on('again',start);on('choose',config)
}
on('play',config);on('start',start);on('back',()=>page('home'));on('keys',controls);on('showKeys',controls);on('records',records);on('pause',pause);on('mute',toggleSound)
on('full',async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{modal('screen','Pantalla completa','<p>Usa Control + ⌘ + F para ampliar la ventana en tu Mac.</p>')}})
function change(track,d){if(track){ti=(ti+3+d)%3;t=route(ti)}else ci=(ci+4+d)%4;refresh()}
for(let i of ['t','c'])for(let d of [-1,1])on(i+(d<0?'prev':'next'),()=>change(i==='t',d))
function message(q,d=1.65){toast=q;duration=d}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 const k=e.code
 if(k==='Tab'||((k==='Space'||k==='Enter')&&document.activeElement.tagName==='BUTTON'))return
 if(k.startsWith('Arrow')||k==='Space')e.preventDefault()
 if(e.repeat)return
 if(k==='KeyM')return toggleSound()
 if(dialog){
  if(k==='Escape')dialog==='end'?config():close()
  else if(k==='Enter'&&dialog==='pause')close()
  else if(k==='Enter'&&dialog==='end')start()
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
 if(k==='KeyR'&&count<=0){reset(s);if(versus)for(let j=0;j<360;j++)advance(t,s,bots,difficulty,1/120);view.clear();message('VUELTA A PISTA   +3 S')}
 if(k==='KeyC'){camera=(camera+1)%3;message(['CÁMARA TRASERA','COFRE','CÁMARA ALTA'][camera])}
})
window.addEventListener('keyup',e=>{delete keys[e.code]})
window.addEventListener('blur',()=>{keys={};pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})

function map(menu=false){
 const ctx=$(menu?'outline':'map').getContext('2d'),cx=menu?160:180,cy=menu?95:180
 ctx.clearRect(0,0,cx*2,cy*2);ctx.save()
 if(!menu){
  ctx.beginPath();ctx.arc(cx,cy,162,0,TAU);ctx.fillStyle='#0c1519ac';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#fff8';ctx.stroke();ctx.clip()
 }
 let p=t.at(s.d,s.r),scale=1.37
 if(menu){
  let X=t.list.map(p=>p.x),Z=t.list.map(p=>p.z)
  let a=Math.min(...X),b=Math.max(...X),c=Math.min(...Z),d=Math.max(...Z)
  p={x:(a+b)/2,z:(c+d)/2};scale=Math.min(284/(b-a),151/(d-c))
 }
 ctx.translate(cx,cy);if(!menu)ctx.rotate(-p.a-s.yaw+s.slip)
 ctx.lineJoin=ctx.lineCap='round'
 function path(a,b,color,w){
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath()
  for(let d=a;d<b;d+=3){let q=t.at(d);ctx.lineTo((q.x-p.x)*scale,(q.z-p.z)*scale)}
  ctx.stroke()
 }
 let lo=menu?0:s.d-215,hi=menu?t.L+4:s.d+215
 path(lo,hi,'#101210',menu?13:21);path(lo,hi,'#fff3dd',menu?7:13)
 if(!menu)path(s.d,hi,'#ffac21',9)
 let q=t.at(0);ctx.beginPath();ctx.arc((q.x-p.x)*scale,(q.z-p.z)*scale,10,0,TAU);ctx.fillStyle='#ff8717';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.stroke()
 if(!menu){
  for(const b of bots){
   const pos=t.at(b.d,b.r);ctx.beginPath();ctx.arc((pos.x-p.x)*scale,(pos.z-p.z)*scale,8,0,TAU);ctx.fillStyle='#ff5633';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke()
  }
  ctx.rotate(p.a+s.yaw);ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(15,14);ctx.lineTo(0,9);ctx.lineTo(-15,14);ctx.closePath()
  ctx.fillStyle='#ffbf28';ctx.strokeStyle='#141719';ctx.lineWidth=6;ctx.stroke();ctx.fill()
 }
 ctx.restore()
}
function dial(rev){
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
 const speed=Math.abs(s.v),gear=Math.min(5,1+Math.floor(speed/10)),rpm=.17+.81*clamp((speed-(gear-1)*10)/11)
 txt('ranking',versus?'POS. '+rank(s,bots)+' / 4 · '+levels[difficulty]:'Contrarreloj')
 txt('count',count>0?Math.ceil(count):count>-.74?'¡YA!':'')
 txt('timer',format(s.time+s.penalty));txt('speed',Math.round(speed*3.6));txt('gear',s.v<-.1?'R':gear)
 txt('conditions',['☀  Despejado','☂  Lluvia','≋  Tormenta de arena'][weather.type])
 txt('grip',['Tierra seca','Barro · agarre bajo','Visibilidad baja'][weather.type])
 $('fill').style.width=s.d/t.L*100+'%';txt('distance',km(s.d)+' / '+km(t.L))
 duration-=dt
 txt('notice',duration>0?toast:count>0?'W / ↑  ACELERAR    ·    ESPACIO  DERRAPAR':Math.cos(s.yaw)<0?'SENTIDO CONTRARIO  ·  R PARA VOLVER':s.off?'FUERA DE PISTA':Math.abs(s.slip)>.23&&speed>9?'DERRAPE   '+Math.round(Math.abs(s.slip)*180/Math.PI)+'°':'')
 let warning=''
 if(speed>10&&s.v>0&&Math.cos(s.yaw)>0){
  for(let ahead=15;ahead<Math.min(speed*3+15,t.L-s.d);ahead+=5){
   let k=wrap(t.at(s.d+ahead+14).a-t.at(s.d+ahead-14).a)
   if(Math.abs(k)>.31){
    warning=(k<0?'↰  IZQUIERDA':'↱  DERECHA')+'   ·   '+ahead+' M'
    break
   }
  }
 }
 txt('turn',warning)
 map();dial(rpm);engine(rpm,weather.wet,input.gas)
}
function loop(now){
 requestAnimationFrame(loop)
 let dt=Math.min(.12,Math.max(0,(now-prev)*.001));prev=now
 if(dialog||mode==='home'||!view)return
 if(mode==='config'){view.frame(s,{wet:0,dust:0},0,true,false,dt);return}
 let input={gas:+!!(keys.KeyW||keys.ArrowUp),brake:+!!(keys.KeyS||keys.ArrowDown),turn:Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft)),hand:!!keys.Space}
 count-=dt
 let remain=Math.min(dt,Math.max(-count,0))
 while(remain>0&&s.d<t.L){
  let h=Math.min(1/120,remain)
  step(s,t,cars[ci],input,h);view.hit(s)
  if(versus)advance(t,s,bots,difficulty,h)
  remain-=h
 }
 const stage=Math.floor(s.d/t.L*4)
 if(stage>split&&stage<4){split=stage;message('PARCIAL '+stage+'   ·   '+format(s.time+s.penalty))}
 let weather=forecast(t,s.d)
 view.frame(s,weather,camera,false,input.brake||input.hand,dt,bots)
 hud(weather,input,dt)
 if(s.d>=t.L)finish()
}
requestAnimationFrame(loop)
