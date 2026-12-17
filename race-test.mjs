import {strict as assert} from 'node:assert'
import * as T from 'three'
import {route,initial,cars,step} from './sim.mjs'
import {grid,advance,rank} from './race.mjs'
import {raceView} from './rivals.js'
for(let id=0;id<3;id++){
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
console.log('48 races, impact, animation, cleanup and post restoration OK')
