import {strict as assert} from 'node:assert'
import * as T from 'three'
import {route,initial,cars,step} from './sim.mjs'
import {grid,advance,rank,raceOrder} from './race.mjs'
import {raceView} from './rivals.js'
for(let id=0;id<6;id++){
 const t=route(id)
 for(let car=0;car<4;car++){
  let last=1e9
  for(let level=0;level<=3;level++){
   const bots=grid(car),s=initial()
   assert.equal(bots.length,3)
   for(let k=0;k<120*400&&!bots.every(b=>b.done);k++){
    advance(t,s,bots,level,1/120);s.time+=1/120
   }
   assert(bots.every(b=>b.done&&Math.abs(b.r)<t.w))
   assert.equal(rank(s,bots),4)
   let win=Math.min(...bots.map(b=>b.time))
   assert(win<last);last=win
   if(car===3)console.log(t.name,level,win.toFixed(1))
  }
 }
}
const scene=new T.Scene(),r=raceView(scene),mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),2),mat=new T.Matrix4(),post={parts:[[mesh,0,mat],[mesh,1,mat]],d:18,r:9.05,p:route(0).at(18,9.05)}
const world={posts:[{}, {},post],edge:8.5},s={...initial(),d:18,v:22,r:7}
r.hit(world,s);assert(!post.broken)
s.r=8.3;r.hit(world,s);assert(post.broken);assert.equal(scene.children.length,7)
const tmp=new T.Matrix4();mesh.getMatrixAt(0,tmp);assert.equal(tmp.elements[0],0)
let y=scene.children[0].position.y
r.draw(null,[],s,.05);assert(scene.children[0].position.y>y)
for(let i=0;i<180;i++)r.draw(null,[],s,1/60)
assert.equal(scene.children.length,0);r.clear(world);assert(!post.broken)
mesh.getMatrixAt(1,tmp);assert.equal(tmp.elements[0],1)
const multi=route(1)
const later={...initial(),r:8.2,d:multi.L+18,v:21,id:6}
world.L=multi.L
r.hit(world,later)
assert(post.broken&&later.damage>0&&later.v<21&&later.crashKind==='post')
r.clear(world)
later.air=1.8;r.hit(world,later)
assert(!post.broken&&scene.children.length===0)
console.log('96 races, impact, animation, cleanup and post restoration OK')

const active={...initial(),d:120,time:10}
const field=[{i:0,d:120,time:10,done:false},{i:1,d:120,time:10,done:false},{i:2,d:300,time:8,done:true},{i:3,d:300,time:7,done:true}]
assert.deepEqual(raceOrder(active,field),[field[3],field[2],active,field[0],field[1]])
assert.equal(rank(active,field),3)
const finished={...active,finished:true,penalty:3,time:5}
assert.deepEqual(raceOrder(finished,field),[field[3],finished,field[2],field[0],field[1]])
console.log('Finished-rival timing and stable tie ordering OK')
