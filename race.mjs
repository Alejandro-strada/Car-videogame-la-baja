import {damageState,settle,bodies} from './impacts.mjs'
import {contact} from './contact.mjs'
import {cars,clamp,wrap,forecast} from './sim.mjs'
export const levels=['Fácil','Media','Difícil','Experto']
export function grid(player,count=3){
 const order=cars.slice(0,4).map((_,id)=>id).filter(id=>id!==player)
 const second=[6,4,5,3,0].filter(id=>id!==player)
 return Array.from({length:count},(_,i)=>{
  const id=i<3?order[i]:second[i-3]
  const setup=i<3?{}:{paint:[2,5,3,4][i-3],livery:i===4?3:i===3?1:2,rim:i===6?1:0}
  return {...damageState(),id,i,setup,name:['VEX','NITRO','KRYPT','RUSH','ONYX','BLITZ','FANG'][i],kick:0,dr:0,spin:0,
   d:2+Math.floor(i/2)*9.2+(i%2)*6.9,r:i%2?-2.08:2.08,v:0,yaw:0,time:0,done:false,braking:false}
 })
}
// One ordering for the HUD, names and final race position. A finished driver
// is ahead of every active driver; equal distances use grid order.
export function raceOrder(s,bots){
 const finished=b=>b===s?!!s.finished:!!b.done
 const elapsed=b=>b===s?s.time+s.penalty:b.time
 return [s,...bots].sort((a,b)=>Number(finished(b))-Number(finished(a))||
  (finished(a)&&finished(b)?elapsed(a)-elapsed(b):b.d-a.d)||
  (a.i??-1)-(b.i??-1))
}
export const rank=(s,bots)=>raceOrder(s,bots).indexOf(s)+1
export function advance(t,s,bots,level,h){
 for(const b of bots){
  if(b.done)continue
  settle(b,h)
  const car=cars[b.id],w=forecast(t,b.d),i=b.i
  const point=t.at(b.d),dir=point.a,curve=wrap(t.at(b.d+19).a-dir)/19
  const next=wrap(t.at(b.d+44).a-t.at(b.d+19).a)/25
  const bend=Math.max(Math.abs(curve),Math.abs(next)*.81)
  const style=[1.02,.992,1.01,.95,.98,1.015,.97][i]
  const mistake=Math.max(0,Math.sin(b.d*.007+i*2.4)-.91)*[3,2,1,.4][level]
  const top=[30,37.8,43,48][level]*(style-mistake+.024*Math.sin(b.d*.012+i*4))
  const crest=clamp((point.pitch-t.at(b.d+15).pitch)*3)
  let target=Math.min(top,Math.sqrt((t.traction??1)*[6.9,10.9,14.7,17.9][level]/Math.max(.001,bend)))* (1-w.wet*.155-w.dust*.09-crest*.23)
  let lane=[-4.15,1.48,4.12,-4.25,-1.45,1.5,4.19][i]+Math.sin(b.d*.016+i)*.32+clamp(curve*38,-1,1)*.75
  let gap=s.d-b.d
  if(gap< -8&&gap> -30&&i%2===0)lane+=clamp(s.r-lane,-1.7,1.7)
  if(!s.finished&&Math.abs(gap)<17&&Math.abs(s.r-lane)<2.56){
   const sign=b.r<s.r?-1:1
   lane=clamp(s.r+sign*2.65,-t.w+1.18,t.w-1.18)
   if(gap>0&&gap<8&&Math.abs(b.r-s.r)<2.15)target=Math.min(target,Math.max(0,s.v-1))
  }
  for(const o of bots)if(o!==b&&!o.done&&Math.abs(b.d-o.d)<10&&Math.abs(lane-o.r)<2.32){
    lane=o.r+(i<o.i?-2.42:2.42)
  }
  // Steer around a stopped player even when the safety brake holds the bot.
  const blocked=b.time>.45&&!s.finished&&gap>0&&gap<8&&Math.abs(s.v)<1&&Math.abs(b.r-s.r)<2.3
  if(blocked){
   const sign=b.r===s.r?(s.r>0?-1:1):Math.sign(b.r-s.r)
   lane=clamp(s.r+sign*2.7,-t.w+1.08,t.w-1.08)
   if(Math.abs(lane-s.r)<2.3)lane=s.r-sign*2.7
   target=Math.min(target,Math.max(0,(gap-5.6)*.8))
  }else if(b.time<3)lane=b.r
  let dr=clamp((lane-b.r)*1.94,-3.7,3.7)*clamp(b.v/9,blocked?.29:0,1)
  b.dr=dr
  b.kick*=Math.exp(-h*(4.8-w.wet*1.5))
  b.spin*=Math.exp(-h*4)
  b.r=clamp(b.r+(dr+b.kick)*h,-t.w+1.06,t.w-1.06)
  b.yaw=Math.atan2(dr,Math.max(5,b.v))+b.spin
  target*=1-b.damage*.117
  b.braking=target<b.v-1
  b.v+=clamp(target-b.v,-13*h,car.acc*[.73,.96,1.07,1.16][level]*style*h-9.81*Math.sin(point.pitch)*h)
  for(const o of bots)if(o!==b&&!o.done&&o.d>b.d&&o.d-b.d<8&&Math.abs(o.r-b.r)<2&&b.v>o.v)b.v=Math.max(o.v,b.v-10*h)
  b.time+=h
  b.d=Math.min(t.total??t.L,b.d+h*b.v/clamp(1-b.r*curve,.81,1.21))
  b.done=b.d>=(t.total??t.L)
 }
 for(let i=0;i<bots.length;i++){
  if(!s.finished&&!s.recover&&s.time>0&&s.d<(t.total??t.L))contact(s,bots[i],t)
  for(let j=0;j<i;j++)contact(bots[j],bots[i],t)
 }
}
export function strikes(s,d,r){
 const dz=d-s.d,dx=r-s.r,c=Math.cos(s.yaw),a=Math.sin(s.yaw)
 const [l,w]=bodies[s.id??3]
 return Math.abs(dx*c-dz*a)<w+.08&&Math.abs(dz*c+dx*a)<l+.08
}
