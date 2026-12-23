import assert from 'node:assert/strict'
import {cars,initial,reset,route,step} from './sim.mjs'
import {settings,tuneForRally} from './tuning.mjs'
import {owned,tune} from './garage.mjs'
import {power,revStart,shiftGear,slipstream,tyreGrip} from './powertrain.mjs'
import {boundary,bodies,settle,strike} from './impacts.mjs'
import {barrier} from './course.mjs'
import {timeTrial} from './ghost.mjs'

const model=tune(3),manual={...model,manual:true}
const road={id:0,w:12,L:8500,sky:[0,0,0,0,0],at:()=>({x:0,y:0,z:0,a:0,pitch:0})}
const h=1/120,release={gas:0,brake:0,hand:false,turn:0}
function drive(s,c,seconds,input,track=road){
 for(let i=0;i<Math.round(seconds/h);i++)step(s,track,c,{...release,...input},h)
 return s
}
const start=(x={})=>({...initial(),id:3,...x})
assert.equal(cars.length,bodies.length)
assert(owned(6)&&cars[6].truck&&tune(6).grip>1)
assert.deepEqual(settings({spring:500,bias:-40,compound:8}),settings())
const short=tuneForRally(cars[3],{gearing:3,spring:9})
assert(Number.isFinite(short.damping)&&short.acc>model.acc&&short.max<model.max)
assert(tuneForRally(cars[3],{lock:1}).turn>tuneForRally(cars[3],{lock:9}).turn)
const rev=start()
revStart(rev,.72,1)
assert(rev.launch>.6&&rev.rpm>.65)
assert(drive(rev,model,1,{gas:1}).v>drive(start(),model,1,{gas:1}).v)
const low=drive(start(),manual,4,{gas:1})
assert.equal(low.gear,1)
assert(low.v<15&&low.rpm>.94)
assert(!shiftGear(low,manual,-1))
assert(shiftGear(low,manual,1)&&!shiftGear(low,manual,1))
drive(low,manual,1,{gas:1})
assert(low.gear===2&&low.v>19&&!shiftGear(low,manual,-1))
const auto=drive(start(),model,5,{gas:1})
assert(auto.gear>=3&&auto.v>low.v)
const burst=drive(start({v:23,gear:3}),model,2.5,{gas:1,boost:true})
const coast=drive(start({v:23,gear:3}),model,2.5,{gas:1})
assert(burst.v>coast.v+2&&burst.boost<.5)
const energy=burst.boost
drive(burst,model,.7,{brake:1,boost:true})
assert(!burst.boosting&&burst.boost>energy&&burst.brakeHeat>0)
const temp=burst.brakeHeat
drive(burst,model,1,{})
assert(burst.brakeHeat<temp)
const drained=drive(start(),model,7,{gas:1,boost:true})
assert(drained.boost<.01&&!drained.boosting)
assert.equal(drive(start({boost:0}),model,1,{brake:1,boost:true}).boost,0)
assert(drive(start({v:33,brakeHeat:1}),model,.52,{brake:1}).v>drive(start({v:33}),model,.52,{brake:1}).v)
assert(slipstream({d:99,v:25,yaw:0,r:0},[{d:8,r:0,v:24}],100)>.85)
assert.equal(slipstream(auto,[{d:auto.d+8,r:6,v:24}],road.L),0)
const tyres=[0,1,2,3].map(compound=>({...model,compound}))
for(const [id,best] of [[0,1],[3,2],[5,3]]){
 const grip=tyres.map(c=>tyreGrip(start(),{id},c,0))
 assert.equal(grip.indexOf(Math.max(...grip)),best)
 assert(tyreGrip(start({tyreWear:.82}),{id},model,0)<grip[0])
}
const wet={...road,sky:[1,1,1,1,1]}
const off=drive(start(),{...model,tc:false},.8,{gas:1},wet)
assert(off.spin>drive(start(),model,.8,{gas:1},wet).spin)
const rolling=drive(start({v:26}),model,.5,{})
const locked=drive(start({v:26}),model,.5,{hand:true,turn:1})
assert(locked.tyreWear>rolling.tyreWear)
const front=drive(start({v:24}),{...model,bias:70},.4,{turn:1,brake:1})
const rear=drive(start({v:24}),{...model,bias:50},.4,{turn:1,brake:1})
assert(front.rot<rear.rot)
for(let i=0;i<9;i++)power(rolling,model,release,rolling.v,1,0,h)
assert(Number.isFinite(rolling.rpm))
console.log('Launch, manual gears, redline, boost, draft, tyre wear, brake heat and tuning OK')

const city=route(5)
function hit(yaw,side=1){
 const s=start({r:side*city.w,d:84,v:36,yaw:side*yaw})
 boundary(s,city)
 assert(side*s.r<city.w+1&&s.v>0&&s.v<=36)
 return s
}
const graze=hit(.08),heavy=hit(.68),mirror=hit(.68,-1)
assert(graze.damage>0&&graze.damage<.03&&graze.v>33)
assert(heavy.damage>.24&&heavy.dentRight>0&&heavy.dentFront>0&&heavy.dentLeft===0)
assert.equal(heavy.v,mirror.v);assert.equal(heavy.dentRight,mirror.dentLeft)
assert(heavy.v<graze.v-4&&heavy.shake>graze.shake)
assert.equal(hit(-.4).damage,0)
const before=heavy.damage
strike(heavy,'wall',.17,1,0)
assert.equal(heavy.damage,before)
settle(heavy,1);strike(heavy,'car',.8,0,-1)
assert(heavy.dentRear>0&&heavy.damage>before)
assert.equal(barrier(city,3,1).kind,'wall')
for(const id of [2,4]){
 const t=route(id),d=id===2?520:411
 assert.equal(barrier(t,t.L+d,-1).kind,'rail')
}
heavy.tyreWear=.8;heavy.brakeHeat=.85;heavy.boost=.17
reset(heavy)
assert.equal(heavy.penalty,3);assert(heavy.damage>0&&heavy.tyreWear===.8)
reset(heavy,true)
assert.equal(heavy.penalty,11)
for(const k of ['dentRight','dentLeft','dentRear','dentFront','damage','tyreWear','brakeHeat','shake','impact'])assert.equal(heavy[k],0)
assert.equal(heavy.boost,.17)
console.log('Glancing, hard and mirrored hits, impact cooldown, barriers and roadside service OK')

const data=new Map()
const store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
const trial=timeTrial('track',120,store,true)
for(let i=1;i<=120;i++)trial.update(start({time:i/10,d:i,r:1,air:.01*i,yaw:i<60?3.1:-3.1}))
assert(trial.save())
const retry=timeTrial('track',120,store,true)
assert.equal(retry.best,12)
const ahead=retry.update(start({time:5.8,d:61}))
assert(Math.abs(ahead.d-58)<.01&&Math.abs(ahead.yaw)>3&&ahead.delta<0&&ahead.r===1)
assert(retry.update(start({time:12.01,d:120})).done)
assert(!retry.save())
assert.equal(timeTrial('track',120,store,false).update(start()),null)
assert.equal(timeTrial('track',121,store,true).best,null)
assert.equal(timeTrial('track',120,{getItem(){throw new Error('private storage')}},true).best,null)
console.log('Personal ghost, gap, wraparound yaw, disabled and unavailable storage OK')

