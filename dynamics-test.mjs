import assert from 'node:assert/strict'
import {route,step,cars,initial} from './sim.mjs'

const car=cars[3],coast={gas:0,brake:0,turn:0,hand:false}
function road(traction=1,weather=0,pitch=0){
 return {id:0,L:1000,sky:Array(5).fill(weather),traction,w:100,at:()=>({a:0,y:0,pitch})}
}
function distance(track,h=1/120){
 const s={...initial(),v:100/3.6}
 for(let i=0;i<10/h&&s.v>.01;i++)step(s,track,car,{...coast,brake:1},h)
 assert(s.v<.1&&s.pitch<0)
 return s.d
}
const dry=distance(road()),wet=distance(road(1,1)),snow=distance(road(.76,1))
assert(dry<wet&&wet<snow)
assert(Math.abs(distance(road(),1/60)-dry)<.25)
assert(distance(road(1,0,.1))<dry&&distance(road(1,0,-.1))>dry)
console.log('100 km/h stopping distance (m)',{dry,wet,snow})
function corner(brake){
 const s={...initial(),v:35}
 for(let i=0;i<18;i++)step(s,road(),car,{...coast,turn:1,brake},1/120)
 assert(s.roll>0)
 return s.rot
}
assert(corner(1)<corner(0))
function crest(speed){
 const s={...initial(),v:speed,d:106},t=route(0)
 let apex=0
 for(let i=0;i<1000&&s.d<211;i++){
  step(s,t,car,coast,1/120)
  apex=Math.max(apex,s.air)
  assert(Number.isFinite(s.heave)&&Math.abs(s.heave)<.2)
 }
 assert.equal(s.air,0)
 return apex
}
assert.equal(crest(15),0)
assert(crest(40)>.15)
console.log('Braking, cornering, grade, takeoff and landing OK')
