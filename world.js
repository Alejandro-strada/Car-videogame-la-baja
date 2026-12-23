import {SECTORS} from './lap-clock.mjs'
import {festival} from './festival.js'
import {startRange,gridFace} from './course.mjs'
import {pacific} from './coast.js'
import {horizon,landmarks} from './horizons.js'
import * as T from 'three'
import {tex} from './car.js'
import {TAU,rng,clamp,mix,wrap} from './sim.mjs'

import {terrain,stoneMaterial,ridgeTexture} from './materials.js'
import {cliff,cactus,cactusMat,vegetation} from './nature.js'
export function environment(t,mobile=false){
 const group=new T.Group(),R=rng(t.seed),coast=t.id===1,pine=t.id>=2
 const {rivalLights,time,earth,road,dry,mud,wet,lamps,glow}=terrain(t)
 function add(geo,m,x=0,y=0,z=0,a=0){
  let o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.y=-a;o.receiveShadow=true;group.add(o);return o
 }
 const slope=(d,u)=>Math.max(0,Math.abs(u)-t.w-2.4)*(coast&&u<0?-.53:.085+.061*Math.sin(d/t.L*TAU*21)+.025*Math.cos(d/t.L*TAU*62))
 function relief(d,u){
  let e=Math.max(0,Math.abs(u)-t.w-2.4)
  return slope(d,u)+Math.min(1.8,e*.155)*(.4+.46*Math.sin(u*.37+d*.17)+.3*Math.sin(d*.046)+.09*Math.cos(d*.9))
 }
 function surface(widths,m,isroad){
  let pos=[],idx=[],uv=[],n=widths.length
  for(let i=0;i<=t.n;i++){
   let d=i*t.ds
   for(let j=0;j<n;j++){
    let u=widths[j],p=t.at(d,u),side=Math.abs(u)-t.w,e=Math.max(0,side-2.4)
    let y=p.y+(isroad?0:-.021)
    if(!isroad)y+=relief(d,u)
    pos.push(p.x,y,p.z);uv.push(isroad?j/(n-1):u/7.82,i/t.n*Math.round(t.L/(isroad?16:7.82)))
    let k=i*n+j;if(i&&j)idx.push(k-n-1,k-n,k,k,k-1,k-n-1)
   }
  }
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
  const part=add(geo,m);part.userData.kind=isroad?'road':'bank';return part
 }
 surface([-t.w,0,t.w],road,true)
 for(let s of [-1,1])surface([t.w-.18,t.w+2.4,t.w+5,t.w+8,t.w+12,24,29,34,42,49].map(k=>k*s),earth,false)
 // Coarse land under the verge, with water along the west coast.
 const water=coast?pacific(t,relief,time,wet):null
 let base=add(new T.PlaneGeometry(4000,4000),coast?water:earth,0,coast?-9.6:-24);base.rotation.x=-Math.PI/2;base.userData.kind=coast?'water':'bank'
 let batches={};const posts=[],moving=[]
 // Graded banks, dunes and a coastal drop between the roadside and the horizon.
 const cells=new Map()
 for(let point of t.list){
  const key=Math.floor(point.x/32)+','+Math.floor(point.z/32)
  cells.set(key,Math.min(cells.get(key)??Infinity,point.y))
 }
 for(let side of [-1,1]){
  let pos=[],uv=[],idx=[]
  const steps=12
  for(let k=0;k<=Math.ceil(t.n/2);k++){
   const i=Math.min(t.n,k*2)
   let d=i*t.ds
   for(let j=0;j<=steps;j++){
    let u=(46+j*8)*side,p=t.at(d,u),m=j/steps
    let baseH=relief(d,46*side)-1
    let rolling=6+7*Math.sin(p.x*.034+p.z*.029)+4*Math.sin(p.z*.061)+2*Math.cos(p.x*.127)
    let y=p.y+baseH*(1-m)+rolling*Math.sin(m*Math.PI)-m*m*23
    if(coast&&side<0)y=p.y+baseH-j*3
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
     const cap=cells.get((Math.floor(p.x/32)+dx)+','+(Math.floor(p.z/32)+dz))
     if(cap!==undefined)y=Math.min(y,cap-4)
    }
    let k=pos.length/3;pos.push(p.x,y,p.z);uv.push(u/12,d/12)
    if(i&&j)idx.push(k-steps-2,k-steps-1,k,k,k-1,k-steps-2)
   }
  }
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
  add(geo,earth).userData.kind='bank'
 }
 const shapes={post:new T.BoxGeometry(),block:new T.BoxGeometry(),stone:new T.DodecahedronGeometry(1,0),boulder:cliff(11),cliff:cliff(mobile?16:27),trunk:new T.CylinderGeometry(.58,1,1,9),cactus:cactus(mobile)}
 shapes.blossom=new T.DodecahedronGeometry(1,1)
 shapes.building=shapes.block;shapes.light=shapes.block;shapes.frond=shapes.block
 const finishes={snow:new T.MeshStandardMaterial({color:0xd8e7f9,roughness:.82}),light:new T.MeshBasicMaterial({color:0xffe3ab}),boulder:stoneMaterial(),cliff:stoneMaterial(),cactus:cactusMat()}
 for(let k of ['pine','grass','bush','blossom']){
  const item=vegetation(k,t.id===3);shapes[k]=item.geo;finishes[k]=item.mat
 }
 for(const k of ['grass','bush','pine']){
  const mat=finishes[k].clone();finishes[k]=mat
  mat.onBeforeCompile=sh=>{
   sh.uniforms.windTime=time
   sh.vertexShader='uniform float windTime;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=.034*(position.y+.5)*sin(windTime*2.3+instanceMatrix[3].x);')
  }
 }
 function put(key,color,x,y,z,w,h,d,a=0,b=0){
   let list=batches[key]??(batches[key]=[]);list.push([new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,-a,b,'YXZ')),new T.Vector3(w,h,d)),new T.Color(color).multiplyScalar(.72+R()*.35)])
 }
 const up=new T.Vector3(0,1,0)
 function beam(type,color,a,b,width,height){
  const start=new T.Vector3(a.x,a.y,a.z),end=new T.Vector3(b.x,b.y,b.z)
  const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(start,end,up))
  const scale=new T.Vector3(width,height,start.distanceTo(end)+.019)
  const matrix=new T.Matrix4().compose(start.lerp(end,.5),rotation,scale)
  ;(batches[type]??=[]).push([matrix,new T.Color(color)])
 }
 if(t.id===5){
  const stucco=tex(512,512,g=>{
   const grain=rng(413)
   g.fillStyle='#c9bba5';g.fillRect(0,0,512,512)
   for(let i=0;i<44000;i++){
    g.fillStyle=grain()>.48?'#54341224':'#fffdea31'
    g.fillRect(512*grain(),512*grain(),1+grain()*4,1+grain()*3)
   }
   g.fillStyle='#5a4338';g.fillRect(0,455,512,57)
   for(let j=0;j<4;j++){
    g.fillStyle='#8f7459';g.fillRect(0,455+j*14,512,1)
    for(let k=0;k<10;k++)g.fillRect(k*55-(j%2)*27,455+j*14,1,14)
   }
  })
  finishes.building=new T.MeshStandardMaterial({map:stucco,roughness:.88})
  const pane=tex(128,192,g=>{
   const glow=g.createLinearGradient(0,0,0,192)
   glow.addColorStop(0,'#ac541a');glow.addColorStop(.45,'#fff6cc');glow.addColorStop(1,'#b5723e')
   g.fillStyle=glow;g.fillRect(0,0,128,192)
   g.strokeStyle='#27180e';g.lineWidth=12;g.strokeRect(0,0,128,192)
   g.fillStyle='#3a291e';g.fillRect(60,0,8,192);g.fillRect(0,69,128,7)
  })
  shapes.pane=shapes.block
  finishes.pane=new T.MeshBasicMaterial({map:pane})
  const tones=[0xb98d62,0xe2a661,0xd6ba8c,0xc5765a,0xf3d7b9]
  for(let d=0;d<t.L;d+=19)for(let sign of [-1,1]){
   const p=t.at(d,sign*(t.w+6)),h=6+R()*9
   put('building',tones[Math.floor(d/19)%5],p.x,p.y+h*.46,p.z,8,h,13,p.a)
   put('building',0x5f3226,p.x,p.y+h*.96,p.z,8.6,.65,13.4,p.a)
   function facade(j,y,w,height,depth,color,type='rail'){
    const u=-sign*(4+w*.35)
    put(type,color,p.x+u*Math.cos(p.a)-j*2.3*Math.sin(p.a),p.y+y,p.z+u*Math.sin(p.a)+j*2.3*Math.cos(p.a),w,height,depth,p.a)
   }
   facade(0,1.26,.18,2.65,1.44,0x39231c)
   facade(0,2.64,.64,.16,1.91,0xecd399)
   for(let y=3.25;y<h-1;y+=3)facade(0,y,.24,.145,13.18,0xe3c7a0)
   for(let j=-2;j<=2;j++)for(let y=2;y<h-1;y+=3){
    if(j===0&&y===2)continue
    if(R()<.25)continue
    facade(j,y,.15,1.48,1.01,0xffecc2,'pane')
    facade(j,y-.79,.35,.13,1.28,0xeadbbd)
    for(const k of [-1,1])facade(j+k*.319,y,.12,1.51,.36,0x294437)
   }
  }
  for(let d=110;d<204;d+=4){
   const p=t.at(d)
   put('building',0x474542,p.x,p.y+7,p.z,22,1,4.6,p.a)
   for(let sign of [-1,1]){
    const q=t.at(d,sign*9.7)
    put('building',0x797776,q.x,p.y+3,q.z,1,8,4.6,q.a)
    put('light',0xffeabd,q.x-sign*4*Math.cos(q.a),p.y+6.45,q.z-sign*4*Math.sin(q.a),.43,.19,2,p.a)
   }
  }
 }
 // Route landmarks use separate instance batches, culled by distance.
 shapes.rail=shapes.block
 if(coast){
  for(let d=0;d<t.L;d+=5){
   const side=-t.w-2.75,q=t.at(d,side),r=t.at(d+5,side)
   if(Math.cos(q.a)<.16)continue
   put('rail',0x82664a,q.x,q.y+.32,q.z,.21,1.65,.2,q.a)
   put('rail',0xffefe0,q.x,q.y+1.04,q.z,.22,.16,.21,q.a)
   const a=Math.atan2(r.x-q.x,q.z-r.z),len=Math.hypot(q.x-r.x,q.z-r.z)
   for(const y of [.43,.89]){
    put('rail',0x928470,(q.x+r.x)/2,(q.y+r.y)/2+y,(q.z+r.z)/2,.06,.068,len+.1,a)
    const m=batches.rail.at(-1)[0]
    m.elements[9]=q.y-r.y
   }
  }
 }
 if(t.id===4){
  for(const d of [88,t.L*.37,t.L*.69]){
   const q=t.at(d)
   for(const sign of [-1,1]){
    const p=t.at(d,sign*(t.w+2.3))
    put('rail',0xc43719,p.x,p.y+4,p.z,.68,8,.68,p.a)
    put('rail',0x26201f,p.x,p.y+.61,p.z,.86,1.34,.86,p.a)
   }
   for(const [y,size,color] of [[6,21,0xb62812],[8,24,0xda311b],[8.47,25,0x30201b]])
    put('rail',color,q.x,q.y+y,q.z,size,.54,.95,q.a)
   put('rail',0x39221c,q.x,q.y+7,q.z,1.47,1.79,.42,q.a)
  }
 }
 if(t.id===5)for(let d=16;d<t.L;d+=31){
  if(d>101&&d<215)continue
  const sign=d%2?1:-1,q=t.at(d,sign*(t.w+1.18))
  put('rail',0x393635,q.x,q.y+2.9,q.z,.12,5.8,.12,q.a)
  put('rail',0x474544,q.x-sign*Math.cos(q.a),q.y+5.79,q.z-sign*Math.sin(q.a),2.1,.12,.13,q.a)
  put('light',0xffe19a,q.x-1.9*sign*Math.cos(q.a),q.y+5.68,q.z-1.9*sign*Math.sin(q.a),.83,.13,.43,q.a)
 }
 if(t.id===3){
  shapes.snow=new T.SphereGeometry(1,10,6)
  const flake=rng(292)
  for(let d=0;d<t.L;d+=4)for(const sign of [-1,1]){
   const p=t.at(d,sign*(t.w+2.35+flake()*.9))
   put('snow',0xe5f1ff,p.x,p.y-.32,p.z,1.8+flake()*.62,.6+flake()*.84,3.8+flake(),p.a)
  }
 }
 // Wind-cut spurs follow the same crest at different elevations.
 // Keep their random stream separate from the roadside objects.
 const horizonFog={value:.001}
 const ridges=rng(371+t.id),steps=19
 for(let row=0;row<3;row++){
  if(t.id!==0){
   const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
   // Keep the skyline legible above the low fog and precipitation.
   mat.onBeforeCompile=shader=>{
    shader.uniforms.fogLevel=horizonFog
    shader.vertexShader='uniform float fogLevel;\n'+shader.vertexShader.replace('#include <fog_vertex>',`
     #ifdef USE_FOG
      float falloff=mix(1.,min(.89,.00124/max(.001,fogLevel)),smoothstep(28.,183.,position.y));
      vFogDepth=-mvPosition.z*falloff;
     #endif
    `)
    ridgeTexture(shader)
   }
   add(horizon(t.id,row,mobile),mat).userData.kind='ridge'
   continue
  }
  const pos=[],idx=[],uv=[],col=[],n=960
  const rockColor=new T.Color(0xffae79)
  const count=8+row*3
  const peaks=Array.from({length:count},(_,k)=>({
   angle:TAU*(k+.25+ridges()*.52)/count,span:.09+ridges()*.23,height:42+ridges()*107
  }))
  for(let i=0;i<=n;i++){
   const a=(i%n)/n*TAU,phase=a+row*1.25
   let peak=0
   for(const q of peaks)peak=Math.max(peak,q.height*Math.exp(-2.5*(wrap(a-q.angle)/q.span)**2))
   const H=(74+row*44+peak+9*Math.sin(phase*64)+14*Math.sin(phase*11)+9*Math.cos(phase*35)+5*Math.sin(phase*92)+3*Math.cos(phase*233))
   for(let j=0;j<=steps;j++){
    const f=j/steps,k=i*(steps+1)+j,vein=phase+.06*f+.009*Math.sin(phase*18+f*7)
    const ravine=Math.abs(Math.sin(vein*42+1.15*Math.sin(vein*17)))**.7
    const rib=ravine*32+10*Math.sin(vein*104)+5*Math.sin(vein*216)+3*Math.cos(vein*371)
    const r=604+row*160+f*195+rib*(1-.73*f)+18*Math.sin(phase*13+f*2)
    const y=-45+H*f+(20-rib)*Math.sin(f*Math.PI)*.86+2*Math.sin(phase*311+j*4)
    pos.push(291+Math.cos(a)*r,y,Math.sin(a)*r-83)
    uv.push(i/10+f*.29,y/57)
    const strata=.82+.13*Math.sin(y*.27+phase*7)+.07*Math.cos(y*.61+phase*19)
    col.push(...rockColor.clone().multiplyScalar(strata*(1.46-.66*ravine+.4*f)).toArray())
    if(i&&j)idx.push(k-steps-2,k-steps-1,k,k-steps-2,k,k-1)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.setIndex(idx);geo.computeVertexNormals()
  const ridge=stoneMaterial();ridge.vertexColors=true;add(geo,ridge).userData.kind='ridge'
 }
 const clear=(x,z,m=t.w+28)=>!t.list.some(q=>(q.x-x)**2+(q.z-z)**2<m*m)
 const hills=landmarks(t,put,shapes,finishes,clear)
 if(hills){
  const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  m.onBeforeCompile=ridgeTexture
  add(hills,m).userData.kind='ridge'
 }
 const ochre=coast?0x7fabb9:0xffbc88
 for(let s of [-1,1])for(let d=1;d<t.L;d+=1.07+R()*1.69){
  const l=t.w+3.4+R()**2*17,p=t.at(d,l*s),{x,z}=p,y=p.y+relief(d,l*s)-.16
  if(coast&&s<0)continue
  let r=R(),h=2.9+R()*4.2
  if(t.id===5||d<31&&l<t.w+9.5)continue
  if(t.id===4&&r<.53){
    if(!clear(x,z,t.w+2.8))continue
    put('trunk',0x472724,x,y+h*.27,z,.27,h*.72,.27)
    for(let j=0;j<4;j++)put('blossom',j%2?0xffb6d1:0xffe2ea,x+Math.cos(j*2)*1.34,y+h*(.58+.08*j),z+Math.sin(j*2)*1.34,5.3,4.25,5.3,R()*6)
  }else if(pine&&r<.55){
    if(!clear(x,z,t.w+2.8))continue
    h*=1.76
    put('trunk',0x644538,x,y+h*.35,z,.16,h*.76,.16)
    put('pine',t.id===3?0xffffff:0xdfe6d7,x,y+h*.476,z,h*.62,h,h*.62,R()*6)
  }else if(r<.14&&t.id===0){
    if(clear(x,z,t.w+2.8))put('cactus',R()<.4?0x91a57e:0xc6cf9b,x,y,z,h,h,h,R()*6,(R()-.5)*.09)
  }else if(r<.52){
    let v=.41+R()**3*(l-t.w-3)*(coast?.14:.62)
    if(clear(x,z,t.w+2.4+v))put('boulder',ochre,x,y,z,v,v*(R()+.51),v*.92,R()*6,R()*.3)
  }else{
   let size=.79+R()*1.82
   if(t.id!==3&&clear(x,z,t.w+2.2+size))put('bush',t.id===3?0xcddefb:pine?0x9ca576:0xffdc9b,x,y+.33*size,z,size*1.3,size*.83,size*1.3,R()*6)
  }
  if(t.id===0&&l>t.w+12&&R()<.127&&d>60&&d<t.L-55&&(!coast||s>0)){
    let P=t.at(d,39*s),H=7+R()*(pine?47:27)
    for(let j=0;j<4;j++){
      let x=P.x+9*R(),z=P.z+j*5
      if(!t.list.some(q=>(q.x-x)**2+(q.z-z)**2<31**2))
        put('cliff',ochre,x,p.y+H*.21,z,8+R()*8,H*(.48+R()*.48),10+R()*10,R(),R()*.19)
    }
  }
 }
 if(t.id!==5&&t.id!==3)for(let i=0;i<t.L*1.43;i++){
   let d=R()*t.L,u=(R()<.5?1:-1)*(t.w+.22+R()**2*(coast?2:5.1)),p=t.at(d,u),k=.18+R()**2*.73
   put('grass',pine?0xb7ba86:0xffda99,p.x,p.y+relief(d,u)+.36*k,p.z,k*1.94,k,k*1.94,R()*6)
 }
 if(t.id!==5)for(let i=0;i<t.L*2.77;i++){
   let d=R()*t.L,u=(R()<.5?1:-1)*(t.w+.3+R()*(coast?1.9:4)),p=t.at(d,u),k=.023+R()**3*.167
   put('stone',t.id===3?0xb6cfe8:R()<.5?0x9c6040:0xdeb27c,p.x,p.y+relief(d,u),p.z,k,k*.63,k,R())
 }
 // Loose gravel collects along the shoulders and in broken patches.
 const grit=rng(t.seed+89)
 if(t.id!==5&&t.id!==3)for(let i=0;i<t.L*.72;i++){
  const d=grit()*t.L,sgn=grit()<.5?-1:1,edge=t.w*(.56+.44*grit())
  for(let j=0;j<6;j++){
   const u=sgn*(edge+grit()*.88),p=t.at(d+grit()*2.8,u)
   const k=.012+.058*grit()**3*clamp(Math.abs(u)/t.w)
   put('stone',grit()<.53?0x966748:0xd2a271,p.x,p.y+.005,p.z,k,k*.44,k*.76,grit()*6)
  }
 }
 function sign(text,bg,fg,w,h,checker=false){
  let map=tex(w,h,(g,W,H)=>{
   g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='italic 900 '+H*.71+'px sans-serif';g.fillText(text,W/2,H*.55,W*.93)
   if(checker)for(let j=0;j<4;j++)for(let i=0;i<5;i++)if((i+j)%2===0)for(let a of [i, W/(H/4)-1-i])g.fillRect(a*H/4,j*H/4,H/4,H/4)
  });return new T.MeshBasicMaterial({map,side:T.DoubleSide})
 }
 const arrows=[-1,1].map(s=>sign(s===1?'❯':'❮','#ffb315','#131718',128,128)),gate=sign('BAJA  SALVAJE','#161b1c','#ffb01e',1024,128,true)
 // Pennants and sector signs mark the same checkpoints as the lap clock.
 const pennants=[0,1].map(i=>{
  const map=tex(192,768,(g,W,H)=>{
   g.fillStyle=i?'#20201d':'#f79a13';g.fillRect(0,0,W,H)
   g.fillStyle=i?'#ffb326':'#1b1915'
   for(let j=0;j<3;j++)for(let k=0;k<6;k++)if((j+k)%2===0)g.fillRect(k*32,20+j*32,32,32)
   g.translate(96,427);g.rotate(-Math.PI/2);g.textAlign='center';g.textBaseline='middle';g.font='italic 900 91px sans-serif';g.fillText('BAJA SALVAJE',0,0,537)
  })
  const clothMat=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.92,emissive:0x100901})
  clothMat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', 'diffuseColor*=texture2D(map,vec2(gl_FrontFacing?vMapUv.x:1.0-vMapUv.x,vMapUv.y));')
  }
  return clothMat
 })
 const cloth=new T.PlaneGeometry(.96,4.05,8,18),points=cloth.attributes.position
 for(let i=0;i<points.count;i++){
  const u=points.getX(i)+.48,y=points.getY(i)
  points.setZ(i,.21*u*Math.sin(4*u+y*2))
  points.setY(i,y-Math.max(0,y-1.28)**2*u)
 }
 cloth.computeVertexNormals()
 for(let m=0;m<SECTORS;m++)for(let side of [-1,1])for(let k=0;k<3;k++){
  const d=t.L*m/SECTORS+(m?4:37)+k*10
  const p=t.at(d,side*(t.w+1.55)),angle=p.a-side*.34
  const f=add(cloth,pennants[k%2],p.x,p.y+2.94,p.z,angle);f.castShadow=true
  put('block',0x242323,p.x-.49*Math.cos(angle),p.y+2.54,p.z-.49*Math.sin(angle),.061,5.08,.061,angle)
 }
 for(let m=1;m<SECTORS;m++){
  const distance=t.L*m/SECTORS,material=sign('S'+m,'#181d24','#ffda9a',256,128)
  for(const side of [-1,1]){
   const p=t.at(distance,side*(t.w+1.8))
   put('block',0x2a2623,p.x,p.y+.96,p.z,.09,1.92,.09,p.a)
   add(new T.PlaneGeometry(1.76,.88),material,p.x,p.y+1.92,p.z,p.a)
  }
 }
 for(let d=0;d<t.L;d+=18){
  let k=wrap(t.at(d+13).a-t.at(d-12).a)
  for(let s of [-1,1]){
   let p=t.at(d,(t.w+.55)*s)
   posts.push({d,r:(t.w+.55)*s,p,parts:[],broken:false})
   put('post',0xffefd2,p.x,p.y+.52,p.z,.14,1.04,.14,p.a)
   put('post',0xf35812,p.x,p.y+.94,p.z,.16,.26,.16,p.a)
   if(s*k<-.236){
    put('block',0x302827,p.x,p.y+.8,p.z,.12,1.6,.13,p.a)
    add(new T.PlaneGeometry(1.28,1.23),arrows[+(k>0)],p.x,p.y+1.56,p.z,p.a-k*.53)
   }
  }
 }
 for(let s of [-1,1]){
  for(let j=(startRange[0]+1.5)/3;j<startRange[1]/3;j++){
   let p=t.at(j*3,(t.w+gridFace+.295)*s)
   put('block',j%2?0xf26a18:0xfff2d6,p.x,p.y+.47,p.z,.59,.94,2.98,p.a)
  }
  let p=t.at(0,(t.w+.18)*s)
  put('block',0x242323,p.x,p.y+4.25,p.z,.55,8.5,.54,p.a)
 }
 let p=t.at(0);gate.side=T.FrontSide
 for(let angle of [p.a,p.a+Math.PI])add(new T.PlaneGeometry(t.w*2+1,2.03),gate,p.x,p.y+7.76,p.z,angle)
 for(let j=0;j<32;j++)for(let i=0;i<2;i++){
   let p=t.at(i*.43,(j-15.5)*t.w/16)
   put('block',(i+j)%2?0x191919:0xfff4dd,p.x,p.y+.007,p.z,t.w/16,.022,.43,p.a)
 }
 festival({t,put,beam,shapes,moving,finishes,relief,clear,add,mobile})
 for(const item of moving){item.move(0);group.add(item.object)}
 for(let [type,list] of Object.entries(batches)){
   let mat=finishes[type]||new T.MeshLambertMaterial()
   if(type==='temple'||type==='beacon'||type==='cap'){
    // Keep the landmarks in front of the mountain haze under precipitation.
    mat=mat.clone()
    mat.onBeforeCompile=shader=>{
     shader.uniforms.fogLevel=horizonFog
     shader.vertexShader='uniform float fogLevel;\n'+shader.vertexShader.replace('#include <fog_vertex>',`
      #ifdef USE_FOG
       vFogDepth=-mvPosition.z*min(1.,.00155/max(.001,fogLevel));
      #endif
     `)
    }
   }
   let chunks=new Map()
   for(let entry of list){
    const e=entry[0].elements
    let key=Math.floor(e[12]/135)+','+Math.floor(e[14]/135)
    if(['post','block','cliff','window','spire','town'].includes(type))key='full'
    if(!chunks.has(key))chunks.set(key,[])
    chunks.get(key).push(entry)
   }
   for(let chunk of chunks.values()){
    const mesh=new T.InstancedMesh(shapes[type],mat,chunk.length)
    chunk.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);if(type==='post')posts[i>>1].parts.push([mesh,i,matrix])})
    mesh.castShadow=!['grass','stone','window','town','spire','bulb','people','light'].includes(type)&&!(mobile&&type==='cliff');mesh.receiveShadow=true
    mesh.computeBoundingSphere();mesh.userData.kind=type
    mesh.userData.range=({scenery:245,people:110,bulb:210,frond:220,snow:180,pane:320,rail:265,building:320,light:330,blossom:185,grass:85,stone:95,bush:159,boulder:287,pine:352,cactus:302,trunk:345})[type]||0
    group.add(mesh)
   }
 }
 return {moving,horizonFog,rivalLights,time,water,group,road,dry,mud,wet,lamps,glow,posts,edge:t.w,L:t.L}
}
