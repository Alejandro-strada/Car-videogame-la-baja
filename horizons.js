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
  a:TAU*(k+random()*.75)/count+layer*.47,span:.09+random()*.26,h:.43+random()*.57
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
  if(id===3)height=24+layer*70+peak*(102+layer*39)+wave*49+rough*19
  if(id===4)height=layer===2?54+Math.min(.88,cone**1.72)*392+rough*3:35+wave*63+layer*32+rough*3
  if(id===5)height=18+wave*74+layer*42+rough*1.7
  for(let j=0;j<=steps;j++){
   const f=j/steps,k=i*(steps+1)+j,v=p+.026*sin(9*p+f*4)
   const rib=sin(v*39)+.52*sin(v*73+f)+.19*cos(v*157)
   const relief=id===3?25:id===2?14:7
   const alpine=id===3||id===2
   const radius=(alpine?812:655)+layer*147+f*(alpine?243:165)+relief*rib+24*cos(v*9)
   const y=-55+(height+55)*f+relief*.56*rib*sin(f*Math.PI)
   positions.push(291+cos(a)*radius,y,-83+sin(a)*radius)
   c.copy(low).lerp(mid,clamp(.25+.58*f+.22*rib)).lerp(high,layer*.145)
   if(id===3){
    const line=68+layer*52+13*sin(v*35)+20*rib+rough*21
    const ledge=sin(v*111-12*f)+.49*cos(v*226+8*f)
    c.lerp(snow,clamp((y-line)/53)*clamp(.63+ledge*.267+.3*(f-.6)))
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

export function landmarks(t,put,shapes,finishes,clear){
 const id=t.id,random=rng(662+id),terrain=rng(522+id)
 const verts=[],rgb=[],faces=[]
 const distance=(x,z)=>Math.sqrt(t.list.reduce((best,q)=>Math.min(best,(q.x-x)**2+(q.z-z)**2),Infinity))
 function outcrop(x,z,y,r){
  const base=id===1?-11:-31,segments=44,steps=10
  const color=new T.Color([0xb96936,0x9d9b71,0x775340,0xe5f3ff,0x557758][id])
  const upper=r*.72,maxRadius=distance(x,z)-t.w-3.5
  const extent=Math.min(maxRadius,(y-base)*1.96+15)
  for(let j=0;j<=segments;j++){
   const a=TAU*j/segments
   const flank=extent*(.86+.085*Math.sin(a*3)+.055*Math.cos(a*7))
   for(let k=0;k<=steps;k++){
    const f=Math.max(k-1,0)/(steps-1),i=verts.length/3
    const ridge=.53*Math.sin(7*a+f)+.33*Math.cos(13*a-f*3)+.14*Math.sin(22*a+f*4)
    const u=k===0?0:upper+(flank-upper)*f**1.35
    const bump=(3+5*ridge)*Math.sin(Math.PI*f)
    const elevation=y+(base-y)*f**1.11+bump
    verts.push(x+Math.sin(a)*u,k===0?y+.15:elevation,z+Math.cos(a)*u)
    const c=color.clone().multiplyScalar(.88-.41*f+.24*ridge+.09*terrain())
    if(id===3)c.lerp(new T.Color(0x708cab),clamp(.41*ridge+.65*f-.14))
    rgb.push(c.r,c.g,c.b)
    if(k&&j)faces.push(i-steps-2,i-steps-1,i,i-steps-2,i,i-1)
   }
  }
 }
 shapes.mesa=new T.CylinderGeometry(.72,1,1,9)
 shapes.dome=new T.SphereGeometry(1,16,12,0,TAU,0,Math.PI*.55)
 shapes.sail=new T.ConeGeometry(1,1,3)
 finishes.mesa=finishes.cliff
 finishes.dome=new T.MeshStandardMaterial({color:0xf4f7fb,roughness:.28,metalness:.18})
 finishes.sail=new T.MeshLambertMaterial()
 if(id===0){
  // Desert mesas, stone arches, radio relay masts and distant Baja ranch silos.
  for(let j=0;j<14;j++){
   const a=TAU*(j+random()*.6)/14,r=445+random()*135,h=26+random()*38,w=24+random()*32
   const x=291+r*Math.cos(a),z=-83+r*Math.sin(a)
   if(!clear(x,z,w+32))continue
   put('mesa',0xd88e5d,x,h*.38-14,z,w,h,w*.82,random()*TAU)
   if(j%4===0){
    if(clear(x+w*.55,z,w*.5+24))put('cliff',0xc97b4c,x+w*.55,h*.28-10,z,w*.35,h*.65,w*.35,a)
    put('block',0x46484b,x,h*.88-10,z,.9,24,.9)
    put('light',0xff3b1f,x,h*.88+2,z,1.2,1.2,1.2)
   }
  }
  for(const [x,z] of [[520,-340],[75,215]]){
   if(!clear(x,z,38))continue
   put('block',0x8d7660,x,-12,z,16,12,24,.4)
   put('mesa',0xc8c3ba,x+14,-9,z+8,4.2,18,4.2)
   put('mesa',0xc8c3ba,x+23,-10,z+6,3.8,15,3.8)
   put('block',0x5e5852,x-13,-6,z-10,1.2,22,1.2)
   put('light',0xffd38a,x-8,-14,z+12,1.6,1.6,1.6)
  }
  for(let i=0;i<56;i++){
   const a=TAU*random(),r=360+random()*160,h=4.5+random()*5
   const cx=291+r*Math.cos(a),cz=-83+r*Math.sin(a)
   if(clear(cx,cz,24))put('cactus',random()<.5?0x8ea378:0xb9c38f,cx,-23+h*.4,cz,h,h,h,random()*TAU)
  }
 }
 if(id===1){
  // Pacific lighthouse, breakwater pier, coastal villas and offshore sailboats.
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
  for(const [bx,bz,ang] of [[-185,-280,.4],[-260,-50,.9],[-220,170,-.3],[-340,-420,.2]]){
   put('block',0xf4efe6,bx,-8.8,bz,4.2,2.2,14,ang)
   put('sail',0xfffbf2,bx,-1.5,bz,2.8,13,5.5,ang)
  }
  for(let j=0;j<16;j++){
   const a=-.8+j*.11,r=540+random()*65,vx=291+r*Math.cos(a),vz=-83+r*Math.sin(a)
   if(!clear(vx,vz,28))continue
   const y=4+random()*9
   outcrop(vx,vz,y,16)
   put('block',0xf6ead7,vx,y+3.94,vz,12,8,10,a)
   put('cap',0xb84a32,vx,y+10,vz,8.5,4,8.5)
  }
 }
 if(id===2){
  // Mountain astronomical observatory domes and distant pine forest belt.
  for(const [ox,height,oz,s] of [[560,115,-490,1],[620,124,-430,.75],[490,108,-530,.65]]){
   if(!clear(ox,oz,32))continue
   const oy=Math.min(height,14+distance(ox,oz)*.57)
   outcrop(ox,oz,oy-7.4*s,20)
   put('mesa',0xdfe4ea,ox,oy,oz,14*s,16*s,14*s)
   put('dome',0xffffff,ox,oy+8*s,oz,12*s,12*s,12*s)
   put('light',0xffe39c,ox-10*s,oy-4*s,oz+10*s,2.2,2.2,2.2)
  }
 }
 if(id===3){
  // Alpine chalets with glowing windows, cable-car pylons and snowy pines.
  shapes.spire=new T.ConeGeometry(1,1,4)
  shapes.window=shapes.block
  finishes.window=new T.MeshBasicMaterial()
  for(let j=0;j<18;j++){
   const a=TAU*j/18+random()*.18,r=490+random()*110,x=291+r*Math.cos(a),z=-83+r*Math.sin(a),y=18+random()*28
   if(!clear(x,z,30))continue
   outcrop(x,z,y-4.24,16)
   put('block',0x7a573f,x,y,z,14,9,11,a)
   put('spire',0xf2f7ff,x,y+7.5,z,11,7,11,a+.785)
   put('window',0xffd384,x-6.5*Math.cos(a),y+1,z-6.5*Math.sin(a),1.5,3,4,a)
  }
 }
 if(id===4){
  // Multi-tiered pagodas, vermilion Torii gates and distant sakura groves.
  shapes.spire=new T.ConeGeometry(1,1,4)
  shapes.temple=shapes.block
  for(const [px,py,pz] of [[580,28,-420],[180,24,340]]){
   if(!clear(px,pz,30))continue
   outcrop(px,pz,py-3.34,17)
   for(let t=0;t<4;t++){
    const w=14-t*2.4,y=py+t*9
    put('temple',0x88291c,px,y,pz,w*.71,7,w*.71)
    put('temple',0xeead5c,px,y+.8,pz,w*.72,1.4,w*.72)
    put('temple',0x692015,px,y+3,pz,w*1.43,.84,w*1.43)
    put('spire',0x172538,px,y+5,pz,w*1.09,4.5,w*1.09,.785)
    for(const m of [-1,1])for(const n of [-1,1])put('temple',0x542317,px+m*w*.356,y,pz+n*w*.356,.64,6,.64)
   }
   put('temple',0xd4a448,px,py+38,pz,.8,8,.8)
  }
  for(const [tx,ty,tz,ang] of [[420,12,-290,.6],[-40,14,180,1.2]]){
   if(!clear(tx,tz,32))continue
   outcrop(tx,tz,ty,17)
   for(const s of [-1,1])put('block',0xd62d1b,tx+s*6.5*Math.cos(ang),ty+9,tz+s*6.5*Math.sin(ang),1.8,18,1.8,ang)
   put('block',0xd62d1b,tx,ty+16,tz,19,2.2,2.2,ang)
   put('block',0x1f1d21,tx,ty+18,tz,21,1.4,2.6,ang)
  }
 }
 if(id===5){
  // Terraced town and campanili beyond the Italian street circuit.
  shapes.town=shapes.block
  shapes.spire=new T.ConeGeometry(1,1,4)
  shapes.window=shapes.block
  finishes.window=new T.MeshBasicMaterial()
  for(const [x,z,h] of [[-33,-227,56],[415,-551,67],[579,289,61]]){
   put('town',0xdcb58b,x,h/2-13,z,13,h+26,13)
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
 if(!verts.length)return null
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setIndex(faces);geo.computeVertexNormals()
 return geo
}
