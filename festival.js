import * as T from 'three'
import {rng,TAU} from './sim.mjs'
import {finishArch,railFace,trestles,tunnel} from './course.mjs'
import {tex} from './car.js'

// Route-specific architecture, timing gates and crowds. All scenery is
// static and batched in spatial cells, apart from the cable cars and flags.
export function festival({t,put,beam,shapes,moving,finishes,relief,clear,add,mobile}){
 const rand=rng(9624+t.id),road=t.w
 const coal=0x18202b,orange=0xff5e24,linen=0xffefcb,steel=0x667786
 const palette=[0xff5e24,0x15c6c2,0xe85428,0x459feb,0xcf3855,0x9e76ff]
 const local=palette[t.id],wood=0x7e4831
 shapes.scenery=shapes.block
 shapes.people=shapes.stone
 shapes.bulb=new T.SphereGeometry(1,8,5)
 finishes.bulb=new T.MeshBasicMaterial({color:new T.Color(0xffffff).multiplyScalar(3.7)})
 function point(d,u,y){
  const p=t.at(d,u)
  p.y+=y
  return p
 }
 function place(d,u,y,w,h,l,color,type='scenery',turn=0,roll=0){
  const p=point(d,u,y)
  put(type,color,p.x,p.y,p.z,w,h,l,p.a+turn,roll)
 }
 function span(a,b,w,h,color,type='scenery'){beam(type,color,point(...a),point(...b),w,h)}
 function lamp(d,u,y,r,color=0xffd994){place(d,u,y,r,r,r,color,'bulb')}
 function sign(d,y,width,height,heading,sub,base=coal,band=local){
  const image=tex(1536,192,(g,w,h)=>{
   g.fillStyle='#'+base.toString(16).padStart(6,'0');g.fillRect(0,0,w,h)
   const tint='#'+band.toString(16).padStart(6,'0')
   g.fillStyle=tint
   for(let i=0;i<8;i++)for(const x of [0,1320]){
    g.beginPath();g.moveTo(x+i*34,0);g.lineTo(x+i*34+17,0);g.lineTo(x+i*34-61,h);g.lineTo(x+i*34-78,h);g.fill()
   }
   g.textAlign='center';g.fillStyle='#fff7e5';g.font='italic 900 112px sans-serif'
   g.fillText(heading.toUpperCase(),w*.5,114,w*.64)
   g.font='bold 37px sans-serif';g.fillStyle=tint;g.fillText(sub.toUpperCase().split('').join(' '),w*.5,165,w*.6)
  })
  const material=new T.MeshBasicMaterial({map:image,side:T.DoubleSide})
  const p=point(d,0,y)
  add(new T.PlaneGeometry(width,height),material,p.x,p.y,p.z,p.a)
 }
 // Truss with back bracing and separate local staging area.
 for(const side of [-1,1]){
  const u=side*(road+.38)
  for(const f of [finishArch,finishArch+1.1]){
   for(const v of [-.21,.21])place(f,u+v,3.62,.13,7.24,.13,coal)
   for(let k=0;k<6;k++)span([f,u-.21,1.14*k+.04],[f,u+.21,1.14*(k+1)],.088,.08,steel)
  }
  for(let j=0;j<6;j++)span([finishArch,u,j+1],[finishArch+1.1,u,j+2],.105,.085,steel)
  place(finishArch+.5,u,1.16,.86,2.4,1.6,local)
  place(finishArch+.5,u,6.7,.92,1.54,1.6,coal)
  for(let j=0;j<4;j++)lamp(finishArch-.36,u,6.15+.33*j,.105)
 }
 for(const y of [5.37,7.63]){
  place(finishArch+.53,0,y,(road+.72)*2,.19,1.62,steel)
  place(finishArch-.31,0,y,(road+.64)*2,.096,.055,orange)
 }
 sign(finishArch-.28,6.5,(road+.5)*2,2.18,t.name,'Baja Salvaje')
 for(let i=-3;i<=3;i++)place(finishArch-.2,i*1.53,5.21,.97,.11,.35,0xffebae,'light')

 // Spectators are assembled in rows, leaving the escape lane clear.
 if(t.id!==5){
  for(const side of [-1,1]){
   if(t.id===1&&side===-1)continue
   for(let row=0;row<4;row++){
    const u=side*(road+4.1+row*1.04)
    for(let k=0;k<6;k++){
     const d=4.5+k*4
     span([d-2,u,.77+.66*row],[d+2,u,.77+.66*row],1.16,.47,steel)
     if(row===0||row===3)place(d,u,.27+.27*row,.15,2.7+row*.67,.17,coal)
    }
    for(let j=0;j<25;j++){
     if(rand()<.11||mobile&&j%2)continue
     const d=3.1+j*.93+rand()*.22,base=1+.66*row,s=.9+rand()*.17
     const suit=[0xdf3522,0x226bb0,0x2f3844,0xf9c344,0xe3e4d8,0x19795f][Math.floor(rand()*6)]
     const skin=[0xeca775,0x9e6143,0xd98557,0xffce99][Math.floor(rand()*4)]
     for(const v of [-.1,.1])place(d+v,u,base+.34*s,.17,.73*s,.16,coal)
     place(d,u,base+1.04*s,.33,.72*s,.43,suit)
     place(d,u,base+1.57*s,.159,.2,.153,skin,'people')
     place(d,u,base+1.73*s,.18,.077,.173,rand()<.4?local:coal,'people')
     if(!mobile)for(const v of [-1,1]){
      const wave=rand()>.73
      span([d+v*.23,u,base+1.29*s],[d+v*(wave?.42:.28),u-side*.15,base+(wave?1.84:.8)*s],.12,.13,suit)
     }
    }
   }
   for(let i=0;i<=5;i++){
    const d=2+i*4.9
    place(d,side*(road+7.72),3.31,.11,7.74,.11,steel)
    if(i<5){
     const fabric=i%2?linen:local
     span([d,side*(road+5.25),7.06],[d+4.9,side*(road+5.25),7.06],5.69,.12,fabric)
     span([d,side*(road+2.45),6.84],[d+4.9,side*(road+2.45),6.84],.1,.43,fabric)
    }
   }
  }
 }
 // Each timing sector has a matching roadside marker on both banks.
 for(let sector=1;sector<=3;sector++){
  const d=sector*t.L/4
  for(const side of [-1,1]){
   const u=side*(t.w+1.95),p=point(d,u,2.96)
   place(d,u,1.87,.13,3.9,.15,coal)
   const plate=tex(256,256,(g,w,h)=>{
    g.fillStyle='#101a25';g.fillRect(0,0,w,h)
    g.fillStyle='#'+local.toString(16).padStart(6,'0');g.fillRect(0,0,w,68)
    g.font='bold 35px sans-serif';g.textAlign='center';g.fillStyle='#fff'
    g.fillText('PARCIAL',128,47);g.font='italic 900 151px sans-serif';g.fillText('0'+sector,128,212)
   })
   add(new T.PlaneGeometry(1.7,1.7),new T.MeshBasicMaterial({map:plate,side:T.DoubleSide}),p.x,p.y,p.z,p.a)
  }
 }

 if(t.id===0){
  // A wind-powered well, cross-bracing and a slatted water tank.
  for(const [d,side] of [[169,1],[810,-1],[1834,1]]){
   const x=(road+14)*side,y=relief(d,x)
   for(const r of [-1,1])for(const f of [-1,1]){
    span([d+f*1.56,x+r*1.56,y-2],[d+f*.35,x+r*.35,y+12],.155,.155,wood)
    for(let j=0;j<4;j++){
     const b=1.34-.24*j
     span([d+f*b,x+r*b,y+j*2.67],[d+f*b,x-r*(b-.23),y+(j+1)*2.67],.084,.084,0x602f21)
    }
   }
   place(d,x,y+11.3,2.6,.24,2.6,wood)
   place(d,x,y+13,.2,3.4,.2,coal)
   const hub=point(d-1,x,y+14)
   for(let j=0;j<16;j++){
    const a=TAU*j/16,b=Math.cos(a),c=Math.sin(a)
    const end={x:hub.x+b*3*Math.cos(hub.a),y:hub.y+c*3,z:hub.z+b*3*Math.sin(hub.a)}
    beam('scenery',steel,hub,end,.054,.052)
    place(d-1,x+2.26*b,y+14+2.26*c,1.23,.42,.09,j%4?0xa7aa99:0xcf4822,'scenery',0,a)
   }
   place(d+9,x,y+1.14,3.2,5.62,3.2,0x9c6d48,'trunk')
   for(let n=0;n<3;n++)place(d+9,x,y+.48+n*1.76,3.25,.12,3.25,coal,'trunk')
  }
  // An elevated sandstone arch over a straight. The inner edge remains
  // outside the drivable shoulders even at the widest point of the rocks.
  for(const d of [411,1575]){
   const p=point(d,0,0)
   for(const s of [-1,1]){
    for(let k=0;k<4;k++){
     const q=t.at(d+k*4,(road+10.4+k)*s)
     if(clear(q.x,q.z,road+8.9))
      put('cliff',k%2?0xe3a579:0xca7141,q.x,p.y+4.7+k*1.05,q.z,6.8,15+rand()*4,7.8,p.a)
    }
   }
   for(let k=-4;k<=4;k++)place(d,k*3.73,16.4+3.4*Math.cos(k*.36),4.25,4.55+rand(),6.25,k%2?0xd98957:0xf1a165,'cliff',0,-k*.094)
  }
 }
 if(t.id===1){
  // Date palms along the inland promenade. Taper the fronds toward their tips.
  for(let d=66;d<t.L;d+=12+rand()*18){
   if(Math.sin(d*.019)<-.49)continue
   const x=road+5+rand()*8,y=relief(d,x)-.37,h=6+rand()*5
   const q=point(d,x,0)
   if(!clear(q.x,q.z,road+4.2))continue
   place(d,x,y+h*.5,.245,h,.245,0x795137,'trunk')
   const top=point(d,x,y+h)
   for(let k=0;k<(mobile?7:11);k++){
    const a=TAU*k/11+rand()*.35,b=Math.cos(a),c=Math.sin(a),r=2.88+rand()*1.55
    let prev=top
    for(let j=1;j<=4;j++){
     const f=j*.25
     const v={x:top.x+b*r*f,y:top.y+1.3*Math.sin(f*Math.PI)-f*(k%2?.96:.24),z:top.z+c*r*f}
     beam('frond',k%2?0x638534:0x37632c,prev,v,.64*(1-.72*f),.096)
     prev=v
    }
   }
  }
  // Line of wooden breakwaters at the foot of the lighthouse.
  for(let j=0;j<8;j++){
   const z=-122+j*3
   put('scenery',wood,-65,-5.74,z,8,.42,3.04,.04)
   for(const sign of [-1,1])put('trunk',wood,-65+sign*3.78,-8.3,z,.24,7.66,.24)
  }
 }
 if(t.id===2){
  for(let d=90;d<t.L;d+=29+rand()*29){
   const side=Math.sin(d*.008)>0?1:-1
   if(Math.sin(d*.018)<-.51)continue
   for(let k=0;k<4;k++){
    const w=3.8+rand()*4.5,u=side*(road+4+w*1.24),q=point(d+k*5,u,0)
    if(!clear(q.x,q.z,road+3.3+w*1.2))continue
    place(d+k*5,u,1.05,w,5.5+rand()*7,6.4,0xd36736,'cliff',0,(rand()-.5)*.26)
   }
  }
 }
 for(const [from,to] of trestles[t.id]||[]){
  const red=t.id===4,c=red?0xc72a1b:0x805338
  for(const s of [-1,1]){
   const u=s*(road+railFace+.115)
   for(let d=from;d<to;d+=4){
    const end=Math.min(d+4,to)
    place(d,u,.69,.32,1.96,.32,c)
    place(d,u,1.68,.41,.12,.41,coal)
    if(red)lamp(d,u,1.87,.17)
    for(const h of [.33,.71,1.29])span([d,u,h],[end,u,h],.19,.16,c)
    if(!red)span([d,u,.4],[end,u,1.3],.11,.12,wood)
    else for(let i=1;i<5;i++)place(d+(end-d)*i/5,u,.75,.09,1.13,.11,c)
   }
   for(const d of [from,to])place(d,u,2.1,.61,4.4,.61,c)
  }
  if(!red)for(const d of [from,to]){
   place(d,0,5.93,2*road+5.7,.5,.64,wood)
   for(const s of [-1,1]){
    const u=s*(road+railFace+.11)
    place(d,u,3,.62,6.15,.62,wood)
    span([d,u,3.2],[d,u-s*3,5.95],.35,.3,wood)
   }
  }
 }
 if(t.id===3){
  // Twin spans with a sagging cable. The cabins follow the same curve.
  for(const d of [167,1180,2432]){
   const a=point(d,0,0)
   for(const dir of [-1,1]){
    const x=dir*25
    place(d,x,7.55,.67,23,.67,steel)
    place(d,x,18.44,1.23,1.1,6.65,steel)
    for(const i of [-1,1])span([d,x,14.2],[d+2.85*i,x,18.82],.25,.24,steel)
   }
   for(const track of [-1,1]){
    const cable=f=>({
     x:a.x+(f-.5)*50*Math.cos(a.a)-track*2.55*Math.sin(a.a),
     y:a.y+18.77-3.4*Math.sin(Math.PI*f),
     z:a.z+(f-.5)*50*Math.sin(a.a)+track*2.55*Math.cos(a.a)})
    for(let k=0;k<24;k++)beam('scenery',coal,cable(k/24),cable((k+1)/24),.06,.06)
    const cab=new T.Group(),color=track===1?0xd7241c:0x1a6487
    for(const [y,w,h,len,ink] of [[-.72,.117,1.45,.117,coal],[-1.38,2.5,.31,2.15,0xe4efff],[-2.1,2.31,1.39,2,0x14334c],[-3,2.54,.9,2.22,color]]){
     const m=add(new T.BoxGeometry(w,h,len),new T.MeshStandardMaterial({color:ink,roughness:.35}),0,y)
     cab.add(m)
    }
    cab.rotation.y=-a.a
    moving.push({object:cab,move(clock){
     const f=.48+.45*track*Math.sin(clock*.18+d)
     const v=cable(f);cab.position.set(v.x,v.y,v.z)
    }})
   }
  }
 }
 if(t.id===4){
  for(let d=59;d<t.L;d+=11){
   if(Math.sin(d*.019)<.03)continue
   for(const s of [-1,1]){
    const u=s*(road+2.4)
    place(d,u,1.54,.092,3.53,.092,0x512a20)
    place(d,u-s*.32,3.2,.81,.085,.095,coal)
    place(d,u-s*.63,2.66,.27,.42,.27,0xff8237,'bulb')
    for(const y of [2.28,3.03])place(d,u-s*.63,y,.33,.083,.33,coal)
   }
  }
 }
 if(t.id===5){
  // Stone pavements, curbstones, strings of warm lights and tunnel ribs.
  for(let d=0;d<t.L;d+=3.1)for(const s of [-1,1]){
   const to=Math.min(t.L,d+3.1),u=s*(road+.95)
   span([d,u,.055],[to,u,.055],1.89,.195,0x675e64)
   span([d,s*(road+.13),.132],[to,s*(road+.13),.132],.25,.19,0xd5bc99)
   if(d<39)continue
   if(!tunnel(d)){
    const x=s*(road+1.18)
    span([d,x,.54],[to,x,.54],.36,.94,0x242837)
    span([d,x,.997],[to,x,.997],.4,.08,steel)
    if(Math.floor(d/3.1)%2===0)place(d,x-s*.198,.76,.018,.091,.31,0xffb543,'light')
   }
  }
  for(let d=54;d<t.L;d+=37){
   if(tunnel(d)||Math.sin(d*.018)<-.21)continue
   const arc=f=>[d,(2*f-1)*(road+1.61),8.35-1.86*Math.sin(Math.PI*f)]
   for(let i=0;i<21;i++){
    span(arc(i/21),arc((i+1)/21),.04,.036,coal)
    const [m,x,y]=arc((i+.5)/21);lamp(m,x,y-.115,.11,i%4?0xffb259:0xffeec4)
   }
   for(const s of [-1,1])place(d,s*(road+1.61),4.2,.128,8.46,.13,coal)
  }
  for(let d=110;d<204;d+=8){
   for(const s of [-1,1]){
    place(d,s*8.98,3.18,.34,6.46,.38,steel)
    place(d,s*8.76,1.02,.145,.16,8.16,0xff6b22,'bulb')
    span([d,s*8.87,4.67],[d,s*6.61,6.46],.4,.41,steel)
   }
  }
 }
}
