import * as T from 'three'
import {clamp,TAU} from './sim.mjs'

// Gauges, wheel, gloves and steering column sit inside the actual cabin.
// The driver's eyes are attached to the sprung body, not to the road plane.
export function cockpit(body,front,truck,tex){
 const group=new T.Group(),wheel=new T.Group(),dash=new T.Group()
 const eye=new T.Vector3(-.36,truck?1.572:1.199,front+.693)
 group.position.copy(eye)
 group.visible=false;body.add(group)
 group.add(dash)
 const material=(color,metalness=.04,roughness=.76)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive:color,emissiveIntensity:.09})
 const glow=color=>new T.MeshBasicMaterial({color})
 const leather=material(0x15161a),shell=material(0x292c30),metal=material(0xb3afa3,.79,.29)
 const suede=material(0x28242a),thread=material(0xff6421),cream=material(0xeee3cd)
 const orange=glow(0xff5622)
 const {PI,sin,cos}=Math
 function add(parent,geo,m,x,y,z){
  const o=new T.Mesh(geo,m)
  o.position.set(x,y,z);parent.add(o)
  return o
 }
 const box=(p,m,x,y,z,w,h,d)=>add(p,new T.BoxGeometry(w,h,d),m,x,y,z)
 function pad(p,m,x,y,z,w,h,d){
  const o=add(p,new T.SphereGeometry(1,16,12),m,x,y,z)
  o.scale.set(w,h,d);return o
 }
 const circle=(p,m,x,y,z,r)=>add(p,new T.CircleGeometry(r,48),m,x,y,z)
 const ring=(p,m,x,y,z,r,width)=>add(p,new T.TorusGeometry(r,width,12,64),m,x,y,z)
 // Padded dash, brushed metal trim, switches and indicator telltales.
 dash.position.set(.015,-.242,-.536)
 dash.rotation.x=-.2
 box(dash,leather,.31,-.148,-.11,1.87,.49,.201)
 box(dash,shell,.31,-.052,-.021,1.87,.015,.037)
 box(dash,metal,.31,-.011,.002,1.87,.008,.014)
 pad(dash,leather,0,.002,-.038,.266,.127,.087)
 box(dash,shell,0,0,.066,.357,.145,.021)
 for(let j=0;j<4;j++){
  box(dash,leather,.291+.061*j,.018,.004,.046,.089,.018)
  box(dash,j===2?thread:metal,.291+.061*j,.013,.019,.031,.041,.021).rotation.x=.17
 }
 const sweep=PI*1.452
 function gauge(x,step,label){
  const face=tex(512,512,g=>{
   g.translate(256,256);g.fillStyle='#0e1216';g.beginPath();g.arc(0,0,256,0,TAU);g.fill()
   g.textAlign='center';g.textBaseline='middle';g.font='bold 34px sans-serif'
   for(let i=0;i<=40;i++){
    const angle=PI*.5-sweep*.5+sweep*i/40
    const a=-cos(angle),b=-sin(angle)
    g.save();g.rotate(angle)
    g.fillStyle=step===1&&i>=32?'#ff572c':'#f7e4bd'
    g.fillRect(-225,-(i%5?2:4),i%5?15:31,i%5?4:8)
    if(i%5===0){
     g.restore();g.save()
     g.fillStyle=step===1&&i>=32?'#ff6b33':'#f6eacd'
     g.fillText(step*i/5,a*156,b*156)
    }
    g.restore()
   }
   g.fillStyle='#e5c99f';g.font='bold 24px sans-serif';g.fillText(label,0,91)
  })
  const dial=new T.Group()
  dial.position.set(x,.008,.085);dash.add(dial)
  circle(dial,new T.MeshBasicMaterial({map:face}),0,0,.002,.078)
  ring(dial,metal,0,0,.002,.079,.0041)
  const pointer=new T.Group();dial.add(pointer)
  box(pointer,orange,0,.026,.004,.003,.081,.002)
  circle(dial,shell,0,0,.006,.011)
  return pointer
 }
 const tach=gauge(-.089,1,'RPM × 1000'),speed=gauge(.089,30,'km/h')
 const shiftLight=circle(dash,orange,0,.082,.084,.009)
 const pivot=new T.Group();group.add(pivot)
 pivot.position.set(0,-.268,-.331);pivot.rotation.x=-.28;pivot.add(wheel)
 ring(wheel,leather,0,0,0,.149,.0178)
 ring(wheel,suede,0,0,.014,.141,.0022)
 add(wheel,new T.TorusGeometry(.149,.0184,12,8,.127),thread,0,0,0).rotation.z=PI*.5-.063
 for(const a of [-.16,PI+.16,-PI*.5]){
  const arm=new T.Group();arm.rotation.z=a;wheel.add(arm)
  box(arm,metal,.079,0,-.004,.123,.034,.011)
  for(let k=0;k<3;k++)circle(arm,leather,.058+k*.025,0,.003,.008)
 }
 circle(wheel,leather,0,0,.013,.054)
 ring(wheel,metal,0,0,.018,.035,.004)
 circle(wheel,thread,0,0,.019,.019)
 for(let i=0;i<6;i++)circle(wheel,metal,.044*cos(i*PI/3),.044*sin(i*PI/3),.019,.0035)
 const arms=[]
 for(const sign of [-1,1]){
  const glove=new T.Group();glove.position.set(sign*.146,.019,0)
  glove.rotation.z=-sign*.19;wheel.add(glove)
  pad(glove,suede,0,0,.016,.042,.059,.039)
  pad(glove,leather,-sign*.028,.013,.03,.018,.034,.019).rotation.z=sign*.45
  for(let j=0;j<4;j++){
   const x=(j-1.5)*.017
   pad(glove,leather,sign*.003,.01+x,-.011,.035,.012,.02)
   pad(glove,cream,sign*.014,.016+x,.045,.013,.006,.009)
  }
  pad(glove,thread,sign*.005,-.024,.041,.031,.005,.008)
  pad(glove,cream,sign*.005,-.034,.038,.029,.004,.008)
  const sleeve=add(group,new T.CylinderGeometry(.033,.058,1,12),leather,0,0,0)
  arms.push({sleeve,glove,elbow:new T.Vector3(sign*.226,-.43,-.029)})
 }
 const point=new T.Vector3(),segment=new T.Vector3(),up=new T.Vector3(0,1,0)
 function update(s){
  group.visible=true;wheel.rotation.z=-s.steer*1.82
  tach.rotation.z=sweep*(.5-clamp(s.rpm??.14))
  speed.rotation.z=sweep*(.5-clamp(Math.abs(s.v)*3.6/240))
  shiftLight.visible=s.rpm>.9
  for(const {sleeve,glove,elbow} of arms){
   point.copy(glove.position).applyQuaternion(wheel.quaternion).applyQuaternion(pivot.quaternion).add(pivot.position)
   sleeve.position.copy(elbow).lerp(point,.5)
   sleeve.scale.y=segment.subVectors(point,elbow).length()
   sleeve.quaternion.setFromUnitVectors(up,segment.normalize())
  }
 }
 return {eye,group,update}
}
