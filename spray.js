import * as T from 'three'
import {clamp,rng} from './sim.mjs'
import {tex} from './car.js'

// One batch for all four cars. Each axle emits pairs at a distance-based rate.
export function tireSpray(scene){
 const random=rng(429),capacity=256
 const map=tex(256,256,g=>{
  for(let i=0;i<140;i++){
   const a=random()*Math.PI*2,r=Math.sqrt(random())*88
   const x=128+Math.cos(a)*r,y=128+Math.sin(a)*r
   const fade=g.createRadialGradient(x,y,0,x,y,12+random()*28)
   fade.addColorStop(0,'rgba(255,255,255,'+(.66-r*.005)+')')
   fade.addColorStop(1,'rgba(255,255,255,0)')
   g.fillStyle=fade;g.fillRect(x-40,y-40,80,80)
  }
 })
 const geo=new T.PlaneGeometry()
 const alpha=new T.InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('density',alpha)
 const height=new T.InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('heightAboveRoad',height)
 const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float density,heightAboveRoad; varying float opacityScale,ground;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n opacityScale=density; ground=heightAboveRoad+(instanceMatrix*vec4(position,0.)).y;')
  shader.fragmentShader='varying float opacityScale,ground;\n'+shader.fragmentShader
   .replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.a*=opacityScale*smoothstep(.0,.38,ground);')
 }
 const cloud=new T.InstancedMesh(geo,mat,capacity)
 cloud.instanceMatrix.setUsage(T.DynamicDrawUsage)
 cloud.frustumCulled=false;cloud.count=0;scene.add(cloud)
 const pool=Array.from({length:capacity},()=>({pos:new T.Vector3(),vel:new T.Vector3(),life:0}))
 const pivot=new T.Object3D(),sand=new T.Color(0xe4b07d),mist=new T.Color(0xc6d3dd),color=new T.Color()
 const remainder=new Float32Array(8)
 let index=0,stage=0
 function emit(slot,group,speed,wet,slip,dt){
  if(speed<4||stage===5&&wet<.08&&slip<.25)return
  if(stage===3)wet=.45
  if(stage===5)wet=1
  const force=clamp(speed/33+slip*.8)
  remainder[slot]+=dt*(5+speed*.5+slip*11)
  while(remainder[slot]>=1){
   remainder[slot]--
   for(const side of [-1,1]){
    const p=pool[index++%capacity]
    p.tint=0;p.life=1;p.wet=wet;p.angle=random()*6.28
    p.strength=(.24+.29*force)*(slot===0?1:.73)
    p.pos.set(side*.88,.19,1.74+random()*.35).applyQuaternion(group.quaternion).add(group.position)
    p.ground=p.pos.y-.19
    p.vel.set(side*(.65+random()*1.6+wet*1.5),.5+random()+wet*2.6,-speed*.1).applyQuaternion(group.quaternion)
   }
  }
 }
 function puff(point,force,soft,engine=false){
  for(let i=0;i<(engine?1:3+force*7);i++){
   const p=pool[index++%capacity]
   p.life=1;p.wet=0;p.tint=engine?2:soft?0:1;p.angle=random()*6.28
   p.strength=engine?.27:force*.53
   p.pos.copy(point);p.ground=point.y-.3
   p.vel.set((random()-.5)*4,random()*2+1.4,(random()-.5)*4)
  }
 }
 const gray=new T.Color(0x696768),smoke=new T.Color(0x292727)
 function update(camera,dt){
  let n=0
  for(const p of pool){
   if(p.life<=0)continue
   p.life=Math.max(0,p.life-dt*(1.1+p.wet*1.15))
   p.vel.y-=dt*p.wet*14
   p.pos.addScaledVector(p.vel,dt)
   const age=1-p.life,size=p.tint===2?.24+age*1.51:.53+age*(5.6-3*p.wet)
   pivot.position.copy(p.pos);pivot.quaternion.copy(camera.quaternion)
   pivot.rotateZ(p.angle+age*.6);pivot.scale.set(size,size*(1-.36*p.wet),1);pivot.updateMatrix()
   cloud.setMatrixAt(n,pivot.matrix)
   cloud.setColorAt(n,p.tint===2?smoke:p.tint===1?gray:color.copy(sand).lerp(mist,p.wet))
   height.setX(n,p.pos.y-p.ground)
   alpha.setX(n++,p.strength*p.life*clamp((camera.position.distanceTo(p.pos)-1.4)/3))
  }
  cloud.count=n
  if(n){height.needsUpdate=true;alpha.needsUpdate=true;cloud.instanceMatrix.needsUpdate=true;cloud.instanceColor.needsUpdate=true}
 }
 function clear(){cloud.count=0;remainder.fill(0);for(const p of pool)p.life=0}
 function surface(id){
  stage=id
  sand.set(id===3?0xebf5ff:id===2?0x986349:id===4?0x998068:0xe4b07d)
 }
 return {clear,emit,puff,update,surface}
}
