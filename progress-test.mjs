import {strict as assert} from 'node:assert'
import {grid,advance} from './race.mjs'
import {route,tracks,cars,initial,step} from './sim.mjs'
import {setup,tune,profile,reward,level} from './garage.mjs'
for(const [id] of tracks.entries()){
 const t=route(id)
 for(const laps of [1,3,5]){
  const s=initial()
  t.total=laps*t.L
  s.d=t.total-.01;s.v=30
  step(s,t,cars[3],{gas:true,turn:0,hand:false,brake:false},.01)
  assert.equal(s.d,t.total)
  const racers=grid(3,7)
  assert.equal(new Set(racers.map(r=>r.name)).size,7)
  for(const b of racers){b.d=t.total-1;b.v=24}
  advance(t,{...s,finished:true},racers,3,.1)
  assert(racers.every(b=>b.done))
 }
}
const old=profile.credits
reward(1,3,1,350)
assert(profile.credits>old&&level()>1)
setup(3).engine=true
assert(tune(3).acc>cars[3].acc)
console.log('6 routes × 3 lap counts, full grids and progression OK')
import {gamepad} from './inputs.mjs'
const pad={axes:[-.565], buttons:Array.from({length:16},()=>({value:0}))}
pad.buttons[7].value=.6;pad.buttons[0].value=1
assert(Math.abs(gamepad(pad).turn+.5)<.001)
assert.equal(gamepad(pad).gas,.6);assert(gamepad(pad).hand)
assert.equal(gamepad().turn,0)
