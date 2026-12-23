import assert from 'node:assert/strict'
import {paceNote} from './pace-notes.mjs'
import {initial,route,cars} from './sim.mjs'
const road={id:0,L:1000,total:1000,sky:[0,0,0,0,0],at:()=>({a:0})}
const moving={...initial(),v:32,d:0}
assert.equal(paceNote(road,moving,cars[3]),null)
const corner=sign=>({...road,at:d=>({a:sign*Math.max(0,Math.min(40,d-50))*.036})})
const dry=paceNote(corner(1),moving,cars[3]),left=paceNote(corner(-1),moving,cars[3]);
assert.equal(dry.direction,'DERECHA');assert.equal(left.direction,'IZQUIERDA');assert.equal(dry.severity,'CERRADA');assert(dry.brake)
const wet=paceNote({...corner(1),sky:[1,1,1,1,1]},moving,cars[3])
assert(wet.kmh<dry.kmh);assert.equal(wet.distance,dry.distance)
assert.equal(paceNote(corner(1),{...moving,v:-10},cars[3]),null)
assert.equal(paceNote(corner(1),{...moving,yaw:Math.PI},cars[3]),null)
assert.equal(paceNote({...corner(1),total:25},moving,cars[3]),null)
let counts=[]
for(let i=0;i<6;i++){
 const t=route(i);let n=0
 for(let d=0;d<t.L;d+=15){const note=paceNote(t,{...moving,d},cars[3]);if(note){assert(note.distance>=15&&note.kmh>0&&note.kmh<=cars[3].max*3.6+5);n++}}
 assert(n>0);counts.push(n)
}
console.log('Pace notes: left/right, curvature, rain, stopping, finish boundary and all six routes',counts)
