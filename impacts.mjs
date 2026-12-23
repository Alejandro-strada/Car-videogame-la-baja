import {barrier} from './course.mjs'

// Half length, half width (excluding mirrors) and mass in kg.
export const bodies=[
 [2.37,.963,1540],[2.015,.866,1040],[2.185,.906,1150],
 [2.415,.963,1660],[2.285,.991,1480],[2.07,.89,1070],[2.53,1.035,1870]
]
const limit=(x,l=0,h=1)=>Math.max(l,Math.min(x,h))
export const damageState=()=>({
 damage:0,dentFront:0,dentRear:0,dentLeft:0,dentRight:0,
 hit:0,impact:0,shake:0,crashSide:0,crashEnd:0,crashKind:''
})
export function settle(s,h){
 s.hit=Math.max(0,s.hit-h)
 s.shake*=Math.exp(-7.6*h)
}
// Direction points from the centre towards the contact, in body space.
// An extended scrape is a single hit. A new hard impact can interrupt it.
export function strike(s,kind,strength,side=0,end=0){
 const a=limit(strength)
 if(a<=0||(s.hit>0&&a<=Math.max(.35,s.shake*1.2)))return
 const scale=kind==='post'?.076:kind==='snow'?.17:kind==='landing'?.13:kind==='bank'?.24:.34
 const harm=scale*a**1.33
 s.damage=limit(s.damage+harm)
 const lat=side<0?'dentLeft':'dentRight',lon=end>0?'dentFront':'dentRear'
 s[lat]=limit(s[lat]+harm*2.22*Math.abs(side))
 s[lon]=limit(s[lon]+harm*2.22*Math.abs(end))
 s.hit=kind==='post'?.14:.28
 s.crashSide=side;s.crashEnd=end;s.crashKind=kind
 s.shake=a;s.impact=a
}
// Retain speed along the wall, reflect only the incoming normal component.
// The retreat vector is shared between heading and tyre slip, so a glancing
// contact will not spin the car to a stop or turbocharge it in reverse.
export function boundary(s,t){
 if(Math.abs(s.r)<t.w-2.8)return
 const side=Math.sign(s.r)
 const [length,width]=bodies[s.id??3]
 const sin=Math.sin(s.yaw),cos=Math.cos(s.yaw)
 const face=barrier(t,s.d,side)
 const max=t.w+face.extra-width*Math.abs(cos)-length*Math.abs(sin)
 if(Math.abs(s.r)<max)return
 s.r=side*(max-.006)
 const a=s.yaw-s.slip,dx=Math.sin(a),dz=Math.cos(a)
 const normal=side*(s.v*dx+s.kick*dz)
 if(normal<=0)return
 const soft=face.kind==='bank'||face.kind==='snow'
 const along=s.v*dz-s.kick*dx
 const severity=limit((normal-.85)/(soft?19:16))
 const tangent=along*(1-limit(normal*(soft?.017:.008),0,soft?.41:.21))
 const rebound=-side*normal*(soft?.135:.31)
 const reverse=s.v<0?-1:1
 const direction=Math.atan2(rebound*reverse,tangent*reverse)
 const swing=Math.atan2(Math.sin(s.yaw-direction),Math.cos(s.yaw-direction))
 s.slip=limit(swing*.64,-.54,.54)
 s.yaw=direction+s.slip
 s.v=reverse*Math.hypot(tangent,rebound)
 s.rot=s.rot*.31-limit(swing*1.45,-1.13,1.13)
 s.kick=0;s.slide*=.61
 if(normal>.85){
  s.rollRate-=side*cos*severity*.9
  s.pitchRate-=side*sin*severity*1.2
  strike(s,face.kind,severity,side*cos,side*sin)
 }
}
