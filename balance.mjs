import {route,cars,initial,step,wrap,clamp} from './sim.mjs'
import {grid,advance,rank} from './race.mjs'
for(let i=0;i<3;i++)for(let brake of [false,true]){
 let t=route(i),s=initial(),b=grid(3),off=0;s.r=-1.55
 while(s.d<t.L&&s.time<240){
  let k=wrap(t.at(s.d+14).a-t.at(s.d).a)/14
  let turn=clamp(k*s.v+2.4*(-s.r*.046-s.yaw)-.27*s.rot,-1,1)
  let limit=99; if(brake)for(let d=10;d<100;d+=10){const bend=Math.abs(wrap(t.at(s.d+d+9).a-t.at(s.d+d-9).a))/18;limit=Math.min(limit,Math.sqrt(12/(bend+.0001)+17*(d-10)))}
  step(s,t,cars[3],{turn,gas:s.v<limit,brake:s.v>limit+2,hand:false},1/120)
  advance(t,s,b,1,1/120)
  if(s.off)off++
 }
 console.log(t.name,brake?'brake':'full',Math.round(s.time),rank(s,b),Math.round(off/120),s.damage)
}
