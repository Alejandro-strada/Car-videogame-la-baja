import assert from 'node:assert/strict'
import {initial,route,cars} from './sim.mjs'
import {contact} from './contact.mjs'
import {grid,advance} from './race.mjs'

const t=route(0)
const player=()=>({...initial(),id:3,d:100,v:30})
const bot=()=>({...grid(3)[0],r:0,d:104.7,v:15})
const hit=(a,b)=>{contact(a,b,t);return [a,b]}
const [rear,front]=hit(player(),bot())
assert(rear.v<30&&front.v>15&&front.v>rear.v)
assert(Math.abs((rear.v-30)*1660+(front.v-15)*1540)<1e-8)
assert(rear.dentFront>0&&front.dentRear>0&&rear.dentRear===0)
assert(rear.damage>0&&rear.pitchRate<0&&rear.rot===0&&rear.r===0)
const [slow]=hit({...player(),v:17},bot())
assert(slow.damage<rear.damage)
const [away]=hit({...player(),v:10},bot())
assert.equal(away.damage,0)
assert.equal(away.v,10)
const [head]=hit({...player(),yaw:Math.PI,d:109.4},bot())
assert(head.damage>rear.damage)
const [side,rival]=hit({...player(),kick:5},{...bot(),d:101,r:1.89,v:30})
assert(side.kick<5&&rival.kick>0&&side.rot!==0&&rival.spin!==0)
assert.equal(side.v,30)
const [angled]=hit({...player(),yaw:Math.PI/2},{...bot(),d:100,r:3,v:0})
assert(angled.damage>0)
const [clear]=hit(player(),{...bot(),d:100,r:3,v:0})
assert.equal(clear.damage,0)
const [jump]=hit({...player(),air:2},bot())
assert.equal(jump.v,30)
const [lap]=hit({...player(),d:t.L-2},{...bot(),d:2.7})
assert(lap.damage>0)
for(let id=0;id<cars.length;id++){
 const pack=grid(id,7)
 assert.equal(new Set(pack.map(b=>b.name)).size,7)
 assert(pack.every(b=>/^[A-Z]{3,6}$/.test(b.name)))
 const parked={...initial(),id,r:-1.55}
 for(let i=0;i<1200;i++){
  parked.time+=1/120
  advance(t,parked,pack,0,1/120)
 }
 assert(pack.every(b=>b.d>10))
 assert.equal(parked.damage,0)
}
console.log('Car contacts, momentum, side slip, lap seam, gamertags and blocked grid OK')
