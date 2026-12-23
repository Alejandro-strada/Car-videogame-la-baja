import * as T from 'three'
import {rng,clamp} from './sim.mjs'
import {bodies} from './impacts.mjs'

// Fixed-size debris pool shared by the field. Sparks follow the velocity
// vector, paint chips tumble and clods bounce on the local road plane.
export function crashFX(scene,spray,mobile){
 const cap=mobile?70:140,random=rng(87)
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),cap)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.count=0;mesh.frustumCulled=false;scene.add(mesh)
 const pool=Array.from({length:cap},()=>({p:new T.Vector3(),v:new T.Vector3(),color:new T.Color(),life:0}))
 let next=0
 const pivot=new T.Object3D(),axis=new T.Vector3(0,0,1),unit=new T.Vector3(),tmp=new T.Color()
 function emit(t,s,paint){
  const {impact:f,crashKind:kind,crashSide:side,crashEnd:end}=s
  if(!f)return
  const [l,w]=bodies[s.id??3],ground=t.at(s.d,s.r),a=ground.a+s.yaw
  const soft=kind==='bank'||kind==='snow'||kind==='post'||kind==='landing'
  const forward=new T.Vector3(Math.sin(a),0,-Math.cos(a))
  const across=new T.Vector3(Math.cos(a),0,Math.sin(a))
  const start=new T.Vector3(ground.x,ground.y+(kind==='landing'?.2:.57),ground.z)
   .addScaledVector(forward,l*end).addScaledVector(across,w*side)
  spray.puff(start,f,soft)
  for(let i=0;i<(5+f*(mobile?26:47));i++){
   const q=pool[next++%cap]
   q.hot=!soft&&random()<.74
   q.posY=ground.y
   q.life=q.duration=.29+random()*(q.hot?.46:1.54)
   q.size=(q.hot?.014:.033)*(.62+random()*1.19)
   q.p.copy(start).addScaledVector(across,(random()-.5)*.33)
   q.v.copy(forward).multiplyScalar(s.v*(.22+random()*.56)+(random()-.5)*8-end*4)
    .addScaledVector(across,(random()-.5)*13-side*2.9)
   q.v.y=(.95+random()*6.2)*(.48+f)
   if(q.hot)q.color.setRGB(7+random()*8,.77+random()*3.1,.057)
   else if(soft)q.color.set(kind==='snow'?0xe7f3ff:0x77402a)
   else q.color.copy(paint).lerp(tmp.set(0x8c8b89),random())
   q.spin=random()*23+7
  }
 }
 function draw(dt){
  let n=0
  for(const q of pool){
   if(q.life<=0)continue
   q.life-=dt
   q.v.y-=15*dt;q.p.addScaledVector(q.v,dt)
   if(q.p.y<q.posY+.035){
    q.v.multiplyScalar(.59);q.v.y=Math.abs(q.v.y)*.7;q.p.y=q.posY+.035
   }
   const k=clamp(q.life/q.duration),r=q.size*clamp(k*5)
   pivot.position.copy(q.p)
   if(q.hot){
    pivot.quaternion.setFromUnitVectors(axis,unit.copy(q.v).normalize())
    pivot.scale.set(r,r,Math.min(.37,q.v.length()*.024)*k)
   }else{
    pivot.rotation.set(q.life*q.spin,q.spin,q.life*q.spin*.7)
    pivot.scale.set(r*1.5,r*.48,r*2)
   }
   pivot.updateMatrix()
   mesh.setMatrixAt(n,pivot.matrix)
   mesh.setColorAt(n++,tmp.copy(q.color).multiplyScalar(q.hot?k**1.6:1))
  }
  mesh.count=n
  if(n){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
 }
 function clear(){mesh.count=0;for(const p of pool)p.life=0}
 return {draw,emit,clear}
}

export function feedback(g,s,camera,view,clock,reduce){
 if(reduce||s.shake<.018)return
 const w=g.canvas.width,h=g.canvas.height
 const f=s.shake,side=s.crashSide
 camera.rotateX(Math.sin(clock*69)*.027*f)
 camera.rotateZ(Math.cos(clock*47)*.039*f*side)
 if(f<.07||s.crashKind==='landing')return
 const x=side>.31?w:side<-.31?0:w*.5
 const y=Math.abs(side)>.31?h*.52:s.crashEnd>0?0:h
 const shade=g.createRadialGradient(x,y,0,x,y,Math.max(w,h)*.64)
 shade.addColorStop(0,'rgba(255,102,36,'+(.36*f)+')');shade.addColorStop(1,'rgba(208,58,2,0)')
 g.fillStyle=shade;g.fillRect(0,0,w,h)
}
