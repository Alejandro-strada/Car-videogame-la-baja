import {clamp,forecast,wrap} from './sim.mjs'
import {tyreGrip} from './powertrain.mjs'

// Read the same spline, tyres and weather as the simulation. This is a
// conservative driving aid, not a speed limiter or an autopilot.
export function paceNote(t,s,car){
 const speed=s.v
 if(speed<8||Math.cos(s.yaw)<0||s.recover>0)return null
 const limit=Math.min(t.total??t.L,s.d+clamp(speed*4.5,52,160))
 const bendAt=d=>wrap(t.at(d+10).a-t.at(d-10).a)/20
 let distance=0,strongest=0
 for(let ahead=18;s.d+ahead+10<limit;ahead+=4){
  const curvature=bendAt(s.d+ahead)
  if(!distance&&Math.abs(curvature)>=.009){distance=ahead;strongest=curvature}
  if(distance){
   if(ahead-distance>30||curvature*strongest<0)break
   if(Math.abs(curvature)>Math.abs(strongest))strongest=curvature
  }
 }
 if(!distance)return null
 const turn=Math.abs(strongest),surface=forecast(t,s.d+distance),now=forecast(t,s.d)
 const wet=Math.max(surface.wet,now.wet),dust=Math.max(surface.dust,now.dust)
 const grip=(t.traction??1)*(1-.29*wet-.15*dust)*car.grip*tyreGrip(s,t,car,wet)*(1-s.damage*.052)
 const recommended=clamp(Math.sqrt(12.8*grip/turn),9,car.max)
 const brakes=clamp((car.braking??1)*(1-.312*clamp((s.brakeHeat-.73)*3.7))*8.6*grip,2,12)
 const stop=Math.max(0,(speed*speed-recommended*recommended)/(2*brakes))
 const brake=speed>recommended*1.04&&stop+speed*.6>=distance
 return {direction:strongest<0?'IZQUIERDA':'DERECHA',severity:turn>=.034?'CERRADA':turn>=.019?'MEDIA':'SUAVE',distance:Math.round(distance/5)*5,kmh:Math.round(recommended*3.6/5)*5,brake}
}
