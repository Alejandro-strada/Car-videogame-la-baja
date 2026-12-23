import assert from 'node:assert/strict'
import {controls} from './inputs.mjs'

const steering={},pedals={}
const buttons=['left','right','wheel','gas','brake','hand'].map((control,i)=>({
 dataset:{control},parentElement:i<3?steering:pedals,
 classList:{toggle(){}},closest(){return this},setPointerCapture(){},
 getBoundingClientRect(){return {left:0,width:100}}
}))
const [left,right,wheel,gas,brake,hand]=buttons
let hit
const indicator={style:{}}
globalThis.document={
 getElementById:id=>id==='touch'?{querySelectorAll:()=>buttons}:indicator,
 elementFromPoint:()=>hit
}
const device=controls(()=>{})
const event=(pointerId,currentTarget,clientX=50)=>({pointerId,currentTarget,clientX,preventDefault(){}})
const a=event(1,left),b=event(2,gas)
left.onpointerdown(a)
gas.onpointerdown(b)
assert.equal(device.poll().gas,1)
assert.equal(device.poll().turn,-1)
hit=right
left.onpointermove(a)
assert.equal(device.poll().turn,1)
hit=brake
gas.onpointermove(b)
assert.equal(device.poll().gas,0)
assert.equal(device.poll().brake,1)
hit=hand
gas.onpointermove(b)
assert.equal(device.poll().hand,true)
assert.equal(device.poll().brake,0)
left.onpointercancel(a)
gas.onlostpointercapture(b)
assert.equal(device.poll().turn,0)
assert.equal(device.poll().hand,false)
wheel.onpointerdown(event(3,wheel,75))
assert.equal(device.poll().turn,.5)
gas.onpointerdown(b)
device.clear()
assert.equal(device.poll().turn,0)
assert.equal(device.poll().gas,0)
assert.equal(indicator.style.rotate,'0deg')
console.log('Multitouch, sliding, cancellation and wheel reset OK')

// Exercise the held inputs and edge-triggered paddles on a simulated
// standard gamepad, including hardware without a haptic actuator.
const events=[],vibration=[]
const pad={mapping:'standard',connected:true,axes:[0,0],buttons:Array.from({length:16},()=>({value:0,pressed:false})),
 vibrationActuator:{playEffect(kind,args){vibration.push({kind,...args});return Promise.resolve()}}}
const native=Object.getOwnPropertyDescriptor(globalThis,'navigator')
Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>[pad]},configurable:true})
try{
 const game=controls(key=>events.push(key))
 pad.buttons[5].value=1;pad.buttons[7].value=.81
 pad.buttons[12].pressed=true
 assert(game.poll().boost)
 assert.equal(game.poll().gas,.81)
 assert.deepEqual(events,['up'])
 pad.buttons[12].pressed=false
 game.poll()
 pad.buttons[13].pressed=true
 pad.buttons[8].pressed=true
 game.poll()
 assert.deepEqual(events,['up','service','down'])
 game.impact(.01)
 assert.equal(vibration.length,0)
 game.impact(.67)
 assert.equal(vibration[0].kind,'dual-rumble')
 assert.equal(vibration[0].strongMagnitude,.67)
 delete pad.vibrationActuator
 game.impact(.75)
 assert.equal(vibration.length,1)
}finally{
 if(native)Object.defineProperty(globalThis,'navigator',native)
 else delete globalThis.navigator
}
console.log('Gamepad boost, service, shift debounce and optional haptics OK')
