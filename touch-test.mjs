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
