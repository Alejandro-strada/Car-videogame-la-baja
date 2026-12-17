import {strict as assert} from 'node:assert'
import {route,cars,initial,step,reset,forecast,wrap,clamp} from './sim.mjs'
for(let id=0;id<3;id++){
 let t=route(id)
 for(let c of cars){
  let s=initial(),weather=new Set(),off=0
  while(s.d<t.L&&s.time<360){
   let h=1/120
   let a=t.at(s.d).a,k=wrap(t.at(s.d+14).a-a)/14
   let turn=clamp(k*s.v+2.4*(-s.r*.046-s.yaw)-.27*s.rot,-1,1)
   let v=clamp(1/(.025+Math.abs(k)*.94),14,39)
   step(s,t,c,{turn,gas:s.v<v,brake:s.v>v+3,hand:false},h)
   if(s.off)off+=h
   weather.add(forecast(t,s.d).type)
  }
  console.log(t.name,c.name,Math.round(s.d),s.time.toFixed(2),'off',off.toFixed(2),[...weather])
  assert.equal(s.d,t.L);assert.equal(weather.size,3)
  reset(s);assert.equal(s.penalty,3);assert.equal(s.r,0)
 }
}
for(let c of cars)for(let hand of [true,false]){
 let results=[]
 for(let id=0;id<3;id++){
 let t=route(id),s=initial();s.v=26
 for(let i=0;i<76;i++)step(s,t,c,{turn:1,hand,gas:true,brake:false},1/120)
 results.push(Math.round(s.slip*180/Math.PI*10)/10)
 for(let i=0;i<42;i++)step(s,t,c,{turn:-1,hand:false,gas:true,brake:false},1/120)
 assert(Math.abs(s.slip)<.26)
 }
 console.log(c.name,hand?'con freno de mano':'sin freno de mano',results)
}
