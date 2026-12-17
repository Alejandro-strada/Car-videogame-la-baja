import assert from 'node:assert/strict'
import {adaptive,profiles} from './adaptive.mjs'

const tuner=adaptive()
function drive(fps,seconds){
 for(let i=0;i<seconds*fps;i++)tuner.sample(1/fps)
}
drive(60,1)
tuner.sample(.12)
drive(60,1.5)
assert.equal(tuner.current,profiles[3])
drive(25,3)
assert.equal(tuner.current,profiles[0])
drive(60,4)
assert.equal(tuner.current,profiles[0])
drive(60,26)
assert.equal(tuner.current,profiles.at(-1))
drive(50,5)
assert.equal(tuner.current,profiles.at(-1))
tuner.reset()
drive(8,1)
assert.equal(tuner.current,profiles.at(-1))
drive(8,7)
assert.equal(tuner.current,profiles[0])
console.log('Adaptive graphics: warmup, stalls, cooldown, recovery and bounds OK')
