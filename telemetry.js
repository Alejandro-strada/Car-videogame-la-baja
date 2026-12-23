import {rank} from './race.mjs'
import {clamp} from './sim.mjs'
import {icon} from './lobby.js'

const $=id=>document.getElementById(id)
const pct=x=>Math.round(x*100)+'%'
export function dashboard(put){
 const lamps=[...document.querySelectorAll('.signals i')]
 let raceId,lastCount,lastPosition,lastTick,lastEnergy,refresh=0
 function report(id,value,alert){
  put(id,value);$(id).classList.toggle('hot',alert)
 }
 function position(s,bots){
  const place=rank(s,bots)
  if(place!==lastPosition||s!==raceId){
   lastPosition=place
   $('ranking').classList.toggle('solo',!bots.length)
   $('ranking').innerHTML=bots.length?place+'<em>/'+(1+bots.length)+'</em>':icon('timer')
  }
  if(s!==raceId){refresh=0;raceId=s;$('timing').replaceChildren()}
  if(refresh>s.time||!bots.length||s.time<1.2||innerHeight<591||document.body.classList.contains('touch'))return
  refresh=s.time+.195
  const trio=[...bots,s].sort((a,b)=>b.d-a.d).slice(clamp(place-2,0,bots.length-2),clamp(place-2,0,bots.length-2)+3)
  let html=''
  for(const b of trio){
   const mine=b===s
   const n=mine?place:1+Number(s.d>b.d)+bots.filter(o=>o.d>b.d||o.d===b.d&&o.i<b.i).length
   html+='<div class="'+(mine?'mine':'')+'"><b>'+n+'</b>'+(mine?'TÚ':b.name)+'<span>'+(mine?'':b.done?'META':(b.d>s.d?'+':'−')+Math.round(Math.abs(b.d-s.d))+' m')+'</span></div>'
  }
  if($('timing').innerHTML!==html)$('timing').innerHTML=html
 }
 return function update(s,bots,count,beep){
  position(s,bots)
  const rev=Math.round(s.rpm*100)
  if(rev!==lastTick){lastTick=rev;$('revFill').style.setProperty('--revs',100-rev+'%')}
  const energy=Math.round(s.boost*100)
  if(energy!==lastEnergy){lastEnergy=energy;$('energy').style.width=energy+'%';put('battery',energy+'%')}
  $('dial').classList.toggle('active',s.boosting)
  $('dial').classList.toggle('limited',s.limiter||s.rpm>.92&&count<0&&s.gear!==5)
  put('boostLabel',s.boosting?'Activo':s.draft>.12?'Rebufo':'Impulso')
  report('tyres','Desg. '+pct(s.tyreWear),s.tyreWear>.64)
  report('brakes','Freno '+pct(s.brakeHeat),s.brakeHeat>.73)
  report('damage','Daño '+pct(s.damage),s.damage>.22)
  const phase=count>0?Math.ceil(count):count>-.71?0:-1
  if(phase!==lastCount){
   lastCount=phase
   $('hud').classList.toggle('launch',phase>0)
   $('lights').hidden=phase<0;$('lights').classList.toggle('green',phase===0)
   lamps.forEach((l,i)=>l.classList.toggle('on',i<4-phase))
   put('count',phase>0?phase:phase===0?'¡YA!':'')
   if(phase>=0)beep(phase)
  }
 }
}
