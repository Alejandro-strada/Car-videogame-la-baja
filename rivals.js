import * as T from 'three'
import {vehicle} from './car.js'
import {strike} from './impacts.mjs'
import {cars} from './sim.mjs'
import {strikes} from './race.mjs'
const zero=new T.Matrix4().makeScale(0,0,0)
export function raceView(scene,mobile=false){
 const cache=[],pieces=[],box=new T.BoxGeometry(),white=new T.MeshStandardMaterial({color:0xffefce}),red=new T.MeshStandardMaterial({color:0xef3916})
 function clear(world){
  for(const b of cache)if(b)b.group.visible=false
  for(const f of pieces)scene.remove(f.o)
  pieces.length=0
  if(world)for(const post of world.posts)if(post.broken){
   post.broken=false
   for(const [mesh,key,mat] of post.parts){mesh.setMatrixAt(key,mat);mesh.instanceMatrix.needsUpdate=true}
  }
 }
 function hit(world,s){
  if(s.air>1||Math.abs(s.r)<world.edge-2.9||Math.abs(s.v)<.1)return
  const lap=world.L?Math.floor(s.d/world.L)*world.L:0
  const first=Math.max(0,Math.floor((s.d-lap-3)/18))*2
  for(let i=first;i<Math.min(world.posts.length,first+4);i++){
   const post=world.posts[i]
   if(post.broken||!strikes(s,post.d+lap,post.r))continue
   post.broken=true
   const side=Math.sign(post.r),end=Math.sign(s.v)
   strike(s,'post',Math.min(.45,Math.abs(s.v)/76),side*.61,end*.83)
   s.v*=.976;s.kick-=side*Math.min(.55,Math.abs(s.v)*.018)
   for(const [mesh,key] of post.parts){mesh.setMatrixAt(key,zero);mesh.instanceMatrix.needsUpdate=true}
   const {x,y,z,a}=post.p
   for(let j=0;j<7;j++){
    const o=new T.Mesh(box,j===2||j===4?red:white)
    const size=j<3?.26:.09
    o.scale.set(j<3?.135:.045,size,j<3?.135:.055)
    o.position.set(x,y+.25+.11*j,z);o.castShadow=true;scene.add(o)
    const forward=Math.sign(s.v)*Math.min(10,2+Math.abs(s.v)*.3)*(.41+Math.random()*.73)
    const lateral=(.6+Math.random()*2.6)*Math.sign(post.r)
    pieces.push({o,y,age:0,v:new T.Vector3(forward*Math.sin(a)+lateral*Math.cos(a),2+Math.random()*4,-forward*Math.cos(a)+lateral*Math.sin(a)),spin:5+Math.random()*12})
   }
  }
 }
 function draw(t,bots,s,dt,spray,wet,view){
  for(const b of bots){
   // Each base model may appear twice in a full grid.
   const slot=b.i>=8?(2+b.i-8)*cars.length+b.id:b.i<3?b.id:cars.length+b.id
   const m=cache[slot]??(cache[slot]=vehicle(b.id,mobile,true))
   if(m.setup!==b.setup){m.setup=b.setup;m.customize(b.setup)}
   if(!m.group.parent)scene.add(m.group)
   const delta=b.d-s.d-Math.round((b.d-s.d)/t.L)*t.L
   const behind=(view===0||view===2)&&b.i<8&&delta< -3.25&&Math.abs(s.yaw)<.88
   m.group.visible=!behind&&(!b.done||b.i>=8)&&delta>-140&&delta<285
   if(!m.group.visible)continue
   const p=t.at(b.d,b.r)
   m.group.position.set(p.x,p.y+.016,p.z)
   m.group.rotation.set(p.pitch,-p.a-b.yaw,0,'YXZ')
   if(!b.done&&delta<95)spray?.emit(b.i+1,m.group,b.v,wet,Math.abs(b.yaw),dt)
   m.deform(b)
   m.tail.emissiveIntensity=b.braking?5:1.2
   for(const o of m.lights)o.material.opacity=o.userData.front?.41:b.braking?.75:.23
   for(const w of m.wheels)w.tire.rotation.x-=b.v*dt/m.radius
  }
  for(let i=pieces.length-1;i>=0;i--){
   let f=pieces[i],o=f.o
   f.age+=dt;f.v.y-=12*dt;o.position.addScaledVector(f.v,dt)
   if(o.position.y<f.y+.075){o.position.y=f.y+.075;f.v.y=Math.abs(f.v.y)*.28;f.v.x*=.72;f.v.z*=.72;f.spin*=.7}
   o.rotation.x+=f.spin*dt;o.rotation.z+=f.spin*.69*dt
   if(f.age>2.5){scene.remove(o);pieces.splice(i,1)}
  }
 }
 return {clear,hit,draw}
}
