import {clamp} from './sim.mjs'

// Half length and width in metres, then estimated rally mass in kg.
// The shell excludes the mirrors and the decorative tips of the bumpers.
const bodies=[
 [2.37,.963,1540],[2.015,.866,1040],[2.185,.906,1150],
 [2.415,.963,1660],[2.285,.991,1480],[2.07,.89,1070]
]
function box(car){
 const [length,width,mass]=bodies[car.id??3]
 const x=Math.sin(car.yaw),z=Math.cos(car.yaw)
 if(car.i!==undefined)return {length,width,mass,x,z,vx:car.dr+car.kick,vz:car.v}
 const angle=car.yaw-car.slip,tx=Math.sin(angle),tz=Math.cos(angle)
 return {length,width,mass,x,z,tx,tz,vx:car.v*tx+car.kick*tz,vz:car.v*tz-car.kick*tx}
}
function radius(b,x,z){
 return b.length*Math.abs(b.x*x+b.z*z)+b.width*Math.abs(b.z*x-b.x*z)
}
function impulse(car,b,x,z,arm){
 const yaw=clamp(arm*.17,-1.45,1.45)
 if(car.i!==undefined){
  car.v=clamp(car.v+z,-7,65)
  car.kick=clamp(car.kick+x,-11,11)
  car.spin=clamp(car.spin+yaw*.21,-.48,.48)
 }else{
  car.v=clamp(car.v+x*b.tx+z*b.tz,-12,66)
  car.kick=clamp(car.kick+x*b.tz-z*b.tx,-12,12)
  car.rot=clamp(car.rot+yaw,-2.4,2.4)
  car.rollRate+=clamp((x*b.z-z*b.x)*.13,-1.2,1.2)
  car.pitchRate+=clamp((x*b.x+z*b.z)*.085,-.95,.95)
 }
}

// Track coordinates: x is across the road, z follows its tangent.
// Test both axes of both boxes. Only closing speed along the contact
// normal creates an impulse. Separating cars only need overlap correction.
export function contact(a,b,t){
 let dz=b.d-a.d
 if(Math.abs(dz)>5.4)dz-=Math.round(dz/t.L)*t.L
 const dx=b.r-a.r
 if(Math.abs(dz)>5.4||Math.abs(dx)>5.4||a.done||b.done||a.finished||a.air>1.32)return
 const A=box(a),B=box(b)
 let depth=Infinity,nx=0,nz=0
 for(const shape of [A,B]){
  for(let i=0;i<2;i++){
   const x=i?shape.z:shape.x,z=i?-shape.x:shape.z
   const projection=dx*x+dz*z
   const overlap=radius(A,x,z)+radius(B,x,z)-Math.abs(projection)
   if(overlap<=0)return
   if(overlap<depth){
    const sign=projection<0?-1:1
    depth=overlap;nx=x*sign;nz=z*sign
   }
  }
 }
 const share=B.mass/(A.mass+B.mass),correction=Math.min(.38,depth+.001)
 const end=t.total??t.L
 function separate(c,f){
  const limit=c.i===undefined?t.w+2.1:t.w-1.02
  c.r=clamp(c.r+nx*f,-limit,limit)
  if(c.d<end)c.d=clamp(c.d+nz*f,c.i===undefined?0:-9,end-.00001)
 }
 separate(a,-correction*share);separate(b,correction*(1-share))
 const closing=(A.vx-B.vx)*nx+(A.vz-B.vz)*nz
 if(closing<=0)return
 const force=closing*(1+Math.min(.16,closing*.018))
 const friction=clamp((A.vx-B.vx)*nz-(A.vz-B.vz)*nx,-force*.14,force*.14)
 const x=force*nx+friction*nz,z=force*nz-friction*nx
 const arm=(dx*z-dz*x)*.5
 impulse(a,A,-x*share,-z*share,arm*share)
 impulse(b,B,x*(1-share),z*(1-share),arm*(1-share))
 if(a.i===undefined&&closing>1.2&&!a.hit){
  const severity=clamp((closing-1.2)*share/12)
  a.damage=clamp(a.damage+.32*severity**1.35)
  a.hit=.28
  a.impact=severity
 }
}
