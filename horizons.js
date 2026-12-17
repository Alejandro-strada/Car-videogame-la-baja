import * as T from 'three'
import {TAU,wrap,clamp,rng} from './sim.mjs'

// World-space layers retain parallax as the road winds around the valley.
// Colors run from the foot of the slope to the crest.
const palettes=[
 null,
 [0x153c49,0x649a84,0xb5ced3],
 [0x102b2b,0x275541,0x789183],
 [0x203c57,0x617997,0xf1faff],
 [0x123844,0x397963,0x7894ac],
 [0x0b152c,0x1b2440,0x3a4161]
]
export function horizon(id,layer,mobile=false){
 const random=rng(901+id*31+layer),n=mobile?480:800,steps=mobile?13:20
 const positions=[],colors=[],indices=[]
 const [low,mid,high]=palettes[id].map(hex=>new T.Color(hex))
 const snow=new T.Color(0xf7fbff),c=new T.Color()
 const count=id===3?24:13
 const peaks=Array.from({length:count},(_,k)=>({
  a:TAU*(k+random()*.75)/count,span:.09+random()*.26,h:.43+random()*.57
 }))
 const {sin,cos,abs}=Math
 for(let i=0;i<=n;i++){
  const a=TAU*(i%n)/n,p=a+layer*.76
  const wave=.5+.24*cos(p*7)+.17*sin(p*13)+.09*sin(p*19)
  const rough=sin(p*79)*.5+cos(p*121)*.3+sin(p*193)*.2
  let peak=0
  for(const q of peaks)peak=Math.max(peak,q.h*clamp(1-abs(wrap(a-q.a))/q.span))
  const cone=clamp(1-abs(wrap(a+1.88))/.55)
  let height
  if(id===1)height=-32+clamp((cos(a)+.34)*3)*(56+wave*68+layer*31+rough*3)
  if(id===2)height=58+layer*55+wave*108+peak*34+rough*6
  if(id===3)height=55+layer*78+peak*(140+layer*36)+wave*53+rough*16
  if(id===4)height=layer===2?54+Math.min(.88,cone**1.72)*392+rough*3:35+wave*63+layer*32+rough*3
  if(id===5)height=18+wave*74+layer*42+rough*1.7
  for(let j=0;j<=steps;j++){
   const f=j/steps,k=i*(steps+1)+j,v=p+.026*sin(9*p+f*4)
   const rib=sin(v*39)+.52*sin(v*73+f)+.19*cos(v*157)
   const relief=id===3?25:id===2?14:7
   const radius=655+layer*147+f*165+relief*rib+24*cos(v*9)
   const y=-55+(height+55)*f+relief*.56*rib*sin(f*Math.PI)
   positions.push(291+cos(a)*radius,y,-83+sin(a)*radius)
   c.copy(low).lerp(mid,clamp(.25+.58*f+.22*rib)).lerp(high,layer*.145)
   if(id===3){
    const line=78+layer*25+17*sin(v*35)+14*rib+rough*9
    c.lerp(snow,clamp((y-line)/24))
   }
   if(id===4&&layer===2)c.copy(high).lerp(snow,clamp((y-218+rib*20+rough*14)/26))
   c.multiplyScalar(.83+.11*rib+.21*f+random()*.09)
   colors.push(c.r,c.g,c.b)
   if(i&&j)indices.push(k-steps-2,k-steps-1,k,k-steps-2,k,k-1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 return geo
}

export function landmarks(id,put,shapes,finishes){
 const random=rng(662+id)
 if(id===1){
  // Pacific lighthouse on an offshore breakwater.
  shapes.beacon=new T.CylinderGeometry(.77,1,1,24)
  shapes.cap=new T.ConeGeometry(1,1,24)
  finishes.beacon=new T.MeshLambertMaterial()
  const x=-86,z=-153
  for(let i=0;i<18;i++)put('boulder',0x6899ac,x+random()*23-12,-8,z+random()*20-10,9,9+random()*4,9,random()*5)
  for(let j=0;j<4;j++)put('beacon',j%2?0xbf271c:0xfffaf0,x,3+j*6,z,5-j*.58,6,5-j*.58)
  for(const y of [24,28])put('beacon',0x253039,x,y,z,4,.76,4)
  put('light',0xffeb9c,x,26,z,4.1,3.7,4.1)
  put('cap',0x932b20,x,30,z,4.2,3.6,4.2)
  put('rail',0x253039,x,33,z,.22,5,.22)
 }
 if(id===5){
  // Terraced town and campanili beyond the Italian street circuit.
  shapes.town=shapes.block
  shapes.spire=new T.ConeGeometry(1,1,4)
  shapes.window=shapes.block
  finishes.window=new T.MeshBasicMaterial()
  for(const [x,z,h] of [[-33,-227,56],[415,-551,67],[579,289,61]]){
   put('town',0xdcb58b,x,h/2-6,z,13,h+12,13)
   for(const y of [h-13,h-2,h+7])put('town',0xd0a06d,x,y,z,15,.95,15)
   put('town',0xb78a66,x,h+3,z,12,8,12)
   for(const s of [-1,1])for(let k=-1;k<=1;k++){
    put('window',0xffcd83,x+s*6.1,h+3,z+k*3,1,5,1.6)
    put('window',0xffcd83,x+k*3,h+3,z+s*6.1,1.6,5,1)
   }
   put('spire',0x875754,x,h+18,z,10.8,22,10.8,.785)
   put('window',0xffe0b0,x,h+30,z,.32,4,.32)
  }
  for(let j=0;j<105;j++){
   const a=TAU*j/105,r=611+random()*52
   const x=291+r*Math.cos(a),z=-83+r*Math.sin(a)
   const y=29+14*Math.sin(a*6)+random()*28
   put('town',0x96778d,x,(y-42)/2,z,39,y+42,28,-a)
   for(let k=0;k<9;k++){
    const side=30+random()*3
    put('window',k%3?0xffbf6e:0xffefc9,x-side*Math.cos(a)+Math.sin(a)*(k-4)*3,y-4-random()*21,z-side*Math.sin(a)-Math.cos(a)*(k-4)*3,1.7,2.9,1.7)
   }
   if(j%9===0){
    put('town',0xd9ae92,x,y+17,z,14,40,14)
    put('window',0xffcc73,x,y+33,z,14.5,5,14.5)
    put('spire',0x414669,x,y+51,z,13,29,13,.785)
   }
  }
 }
}
