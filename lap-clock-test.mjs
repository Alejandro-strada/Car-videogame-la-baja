import assert from 'node:assert/strict'
import {lapClock} from './lap-clock.mjs'
const c=lapClock(300,3)
const at=(d,time,penalty=0)=>c.update({d,time,penalty})
assert.equal(c.last,null)
at(90,9)
let [s]=at(110,11)
assert.equal(s.duration,10)
assert.equal(s.sector,1)
assert.equal(c.sector,2)
at(95,12);assert.deepEqual(at(110,14),[]) // backing over a checkpoint cannot repeat it
at(160,19);at(160,19,8) // a service stop is charged to the active sector
s=at(210,24,8)[0];assert.equal(s.duration,21)
at(300,33,8);assert.equal(c.results[0].time,41)
assert.deepEqual(c.results[0].sectors,[10,21,10]);assert.equal(c.lap,2)
for(let i=1;i<=3;i++)at(300+i*100,33+i*8,8)
assert.equal(c.results[1].time,24);assert.equal(c.results[1].delta,-17);assert.equal(c.bestLap,24)
assert.equal(c.last.delta,-2)
// A large update can cross several checkpoints; each is still recorded in order.
let events=at(900,78,8)
assert.equal(events.length,3);assert.deepEqual(events.map(e=>e.sector),[1,2,3])
assert(c.done);assert.equal(c.results.reduce((sum,r)=>sum+r.time,0),86)
assert.deepEqual(at(900,79,8),[])
const one=lapClock(150,1);one.update({d:150,time:15,penalty:0})
assert.equal(one.bestLap,15);assert.equal(one.results[0].time,15)
console.log('Per-lap sectors, reverse crossings, penalties, best-lap deltas and official finish time OK')
