import {cars,clamp,wrap,forecast} from './sim.mjs'
export const levels=['Fácil','Media','Difícil']
export function grid(player){
 return cars.map((c,id)=>id).filter(id=>id!==player).map((id,i)=>({
  id,i,name:['Valeria','Mateo','Nico','Renata'][id],d:0,r:[-4.65,1.55,4.65][i],v:0,yaw:0,time:0,done:false,braking:false
 }))
}
export const rank=(s,bots)=>1+bots.filter(b=>b.done?b.time<=s.time+s.penalty:b.d>s.d).length
export function advance(t,s,bots,level,h){
 for(const b of bots){
  if(b.done)continue
  const car=cars[b.id],w=forecast(t,b.d),i=b.i
  const dir=t.at(b.d).a,curve=wrap(t.at(b.d+19).a-dir)/19
  const next=wrap(t.at(b.d+44).a-t.at(b.d+19).a)/25
  const bend=Math.max(Math.abs(curve),Math.abs(next)*.81)
  const top=[29,39.6,47.1][level]*(1-i*.024+.024*Math.sin(b.d*.012+i*4))
  let target=Math.min(top,Math.sqrt([9.8,17.9,24.4][level]/Math.max(.001,bend)))* (1-w.wet*.079-w.dust*.043)
  let lane=[-4.15,1.48,4.12][i]+Math.sin(b.d*.016+i)*.32+clamp(curve*38,-1,1)*.75
  let gap=s.d-b.d
  if(Math.abs(gap)<17&&Math.abs(s.r-lane)<2.56){
   const sign=b.r<s.r?-1:1
   lane=clamp(s.r+sign*2.65,-t.w+1.18,t.w-1.18)
   if(gap>0&&gap<8&&Math.abs(b.r-s.r)<2.15)target=Math.min(target,Math.max(0,s.v-1))
  }
  for(const o of bots)if(o!==b&&!o.done&&Math.abs(b.d-o.d)<10&&Math.abs(lane-o.r)<2.32){
    lane=o.r+(i<o.i?-2.42:2.42)
  }
  let dr=clamp((lane-b.r)*1.94,-3.7,3.7)*clamp(b.v/9)
  b.r=clamp(b.r+dr*h,-t.w+1.06,t.w-1.06)
  b.yaw=Math.atan2(dr,Math.max(5,b.v))
  b.braking=target<b.v-1
  b.v+=clamp(target-b.v,-13*h,car.acc*[.69,.94,1.085][level]*(1-i*.056)*h)
  b.time+=h
  b.d=Math.min(t.L,b.d+h*b.v/clamp(1-b.r*curve,.81,1.21))
  b.done=b.d>=t.L
 }
}
export function strikes(s,d,r){
 const dz=d-s.d,dx=r-s.r,c=Math.cos(s.yaw),a=Math.sin(s.yaw)
 return Math.abs(dx*c-dz*a)<1.065&&Math.abs(dz*c+dx*a)<2.36
}
