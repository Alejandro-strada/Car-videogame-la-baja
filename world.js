import * as T from 'three'
import {tex} from './car.js'
import {TAU,rng,clamp,mix,wrap} from './sim.mjs'

import {terrain,stoneMaterial} from './materials.js'
import {cliff,cactus,cactusMat,vegetation} from './nature.js'
export function environment(t){
 const group=new T.Group(),R=rng(t.seed),coast=t.id===1,pine=t.id===2
 const {time,earth,road,dry,mud,wet,lamps,glow}=terrain(t)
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
 let water
 if(coast){
  const waves=tex(512,512,(g,w,h)=>{
   g.fillStyle='#328ea5';g.fillRect(0,0,w,h)
   for(let i=0;i<3400;i++){
    g.fillStyle=R()<.55?'#e0fbff62':'#2751594d'
    g.fillRect(w*R(),h*R(),3+R()*26,.5+R()*1.8)
   }
  })
  waves.wrapS=waves.wrapT=T.RepeatWrapping;waves.repeat.set(118,156)
  water=new T.MeshStandardMaterial({map:waves,bumpMap:waves,bumpScale:.065,roughness:.33})
 }
 let base=add(new T.PlaneGeometry(4000,4000),coast?water:earth,0,coast?-9.6:-24);base.rotation.x=-Math.PI/2;base.userData.kind=coast?'water':'bank'
 let batches={};const posts=[]
 // Graded banks, dunes and a coastal drop between the roadside and the horizon.
 const cells=new Map()
 for(let point of t.list){
  const key=Math.floor(point.x/32)+','+Math.floor(point.z/32)
  cells.set(key,Math.min(cells.get(key)??Infinity,point.y))
 }
 for(let side of [-1,1]){
  let pos=[],uv=[],idx=[]
  const steps=12
  for(let i=0;i<=t.n;i+=2){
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
 const shapes={post:new T.BoxGeometry(),block:new T.BoxGeometry(),stone:new T.DodecahedronGeometry(1,0),boulder:cliff(11),cliff:cliff(27),trunk:new T.CylinderGeometry(.58,1,1,9),cactus:cactus()}
 const finishes={boulder:stoneMaterial(),cliff:stoneMaterial(),cactus:cactusMat()}
 for(let k of ['pine','grass','bush']){
  const item=vegetation(k);shapes[k]=item.geo;finishes[k]=item.mat
 }
 function put(key,color,x,y,z,w,h,d,a=0,b=0){
   let list=batches[key]??(batches[key]=[]);list.push([new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,-a,b,'YXZ')),new T.Vector3(w,h,d)),new T.Color(color).multiplyScalar(.72+R()*.35)])
 }
 // Layered ridges around the horizon.
 for(let row=0;row<3;row++){
  let pos=[],idx=[],uv=[],col=[],n=740
  for(let i=0;i<=n;i++){
   let a=i/n*TAU,H=76+row*38+30*Math.sin(a*7+row)+17*Math.sin(a*16+row)+8*Math.cos(a*42)+4*Math.cos(a*79)+5*R()
   if(coast&&Math.cos(a)<-.55)H*=.13+.87*clamp((Math.cos(a)+.87)/.32)
   for(let j=0;j<=6;j++){
    let r=625+row*118+j*32+R()*9+12*Math.sin(32*a+j*.17),k=i*7+j
    pos.push(291+Math.cos(a)*r,-42+H*j/6+R()*(13-j*1.9)+10*Math.sin(a*29+row)*Math.sin(j*.45)+4*Math.sin(a*132+row),Math.sin(a)*r-83)
    uv.push(i/14,j/3);col.push(...new T.Color(pine?0xbeada0:0xffc193).multiplyScalar(.52+R()*.48+j*.061).toArray())
    if(i&&j)idx.push(k-8,k-7,k,k-8,k,k-1)
   }
  }
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals()
  let ridge=stoneMaterial();ridge.vertexColors=true;add(geo,ridge).userData.kind='ridge'
 }
 const ochre=pine?0xd7c6bb:coast?0xffe5c0:0xffbc88
 for(let s of [-1,1])for(let d=1;d<t.L;d+=1.07+R()*1.69){
  const l=t.w+3.4+R()**2*17,p=t.at(d,l*s),{x,z}=p,y=p.y+relief(d,l*s)-.16
  if(coast&&s<0)continue
  let r=R(),h=2.9+R()*4.2
  if(pine&&r<.55){
    h*=1.76
    put('trunk',0x644538,x,y+h*.35,z,.16,h*.76,.16)
    put('pine',0xdfe6d7,x,y+h*.476,z,h*.62,h,h*.62,R()*6)
  }else if(r<.14&&!pine){
    put('cactus',R()<.4?0x91a57e:0xc6cf9b,x,y,z,h,h,h,R()*6,(R()-.5)*.09)
  }else if(r<.52){
    let v=.41+R()**3*(l-t.w-3)*.62
    put('boulder',ochre,x,y,z,v,v*(R()+.51),v*.92,R()*6,R()*.3)
  }else{
   let size=.79+R()*1.82
   put('bush',pine?0x9ca576:0xffdc9b,x,y+.33*size,z,size*1.3,size*.83,size*1.3,R()*6)
  }
  if(l>t.w+12&&R()<.127&&d>60&&d<t.L-55&&(!coast||s>0)){
    let P=t.at(d,39*s),H=7+R()*(pine?47:27)
    for(let j=0;j<4;j++){
      let x=P.x+9*R(),z=P.z+j*5
      if(!t.list.some(q=>(q.x-x)**2+(q.z-z)**2<31**2))
        put('cliff',ochre,x,p.y+H*.21,z,8+R()*8,H*(.48+R()*.48),10+R()*10,R(),R()*.19)
    }
  }
 }
 for(let i=0;i<t.L*1.43;i++){
   let d=R()*t.L,u=(R()<.5?1:-1)*(t.w+.22+R()**2*(coast?2:5.1)),p=t.at(d,u),k=.18+R()**2*.73
   put('grass',pine?0xb7ba86:0xffda99,p.x,p.y+relief(d,u)+.36*k,p.z,k*1.94,k,k*1.94,R()*6)
 }
 for(let i=0;i<t.L*2.77;i++){
   let d=R()*t.L,u=(R()<.5?1:-1)*(t.w+.3+R()*(coast?1.9:4)),p=t.at(d,u),k=.023+R()**3*.167
   put('stone',R()<.5?0x9c6040:0xdeb27c,p.x,p.y+relief(d,u),p.z,k,k*.63,k,R())
 }
 function sign(text,bg,fg,w,h,checker=false){
  let map=tex(w,h,(g,W,H)=>{
   g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='italic 900 '+H*.71+'px sans-serif';g.fillText(text,W/2,H*.55,W*.93)
   if(checker)for(let j=0;j<4;j++)for(let i=0;i<5;i++)if((i+j)%2===0)for(let a of [i, W/(H/4)-1-i])g.fillRect(a*H/4,j*H/4,H/4,H/4)
  });return new T.MeshBasicMaterial({map,side:T.DoubleSide})
 }
 const arrows=[-1,1].map(s=>sign(s===1?'❯':'❮','#ffb315','#131718',128,128)),gate=sign('BAJA  SALVAJE','#161b1c','#ffb01e',1024,128,true)
 // Small groups of rally pennants mark the three time splits and the start.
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
 for(let m=0;m<4;m++)for(let side of [-1,1])for(let k=0;k<3;k++){
  const d=t.L*m/4+(m?0:24)+k*10
  const p=t.at(d,side*(t.w+1.55)),angle=p.a-side*.34
  const f=add(cloth,pennants[k%2],p.x,p.y+2.94,p.z,angle);f.castShadow=true
  put('block',0x242323,p.x-.49*Math.cos(angle),p.y+2.54,p.z-.49*Math.sin(angle),.061,5.08,.061,angle)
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
  for(let j=-5;j<=5;j++){
   let p=t.at(j*3,(t.w+.36)*s)
   put('block',j%2?0xf26a18:0xfff2d6,p.x,p.y+.47,p.z,.59,.94,2.98,p.a)
  }
  let p=t.at(0,(t.w+.18)*s)
  put('block',0x242323,p.x,p.y+3,p.z,.55,6,.54,p.a)
 }
 let p=t.at(0);gate.side=T.FrontSide
 for(let angle of [p.a,p.a+Math.PI])add(new T.PlaneGeometry(t.w*2+1,2.03),gate,p.x,p.y+5.45,p.z,angle)
 for(let j=0;j<32;j++)for(let i=0;i<2;i++){
   let p=t.at(i*.43,(j-15.5)*t.w/16)
   put('block',(i+j)%2?0x191919:0xfff4dd,p.x,p.y+.007,p.z,t.w/16,.022,.43,p.a)
 }
 for(let [type,list] of Object.entries(batches)){
   let mat=finishes[type]||new T.MeshLambertMaterial()
   let chunks=new Map()
   for(let entry of list){
    const e=entry[0].elements
    let key=Math.floor(e[12]/135)+','+Math.floor(e[14]/135)
    if(type==='post'||type==='block'||type==='cliff')key='full'
    if(!chunks.has(key))chunks.set(key,[])
    chunks.get(key).push(entry)
   }
   for(let chunk of chunks.values()){
    const mesh=new T.InstancedMesh(shapes[type],mat,chunk.length)
    chunk.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);if(type==='post')posts[i>>1].parts.push([mesh,i,matrix])})
    mesh.castShadow=type!=='grass'&&type!=='stone';mesh.receiveShadow=true
    mesh.computeBoundingSphere();mesh.userData.kind=type
    mesh.userData.range=({grass:85,stone:95,bush:159,boulder:287,pine:352,cactus:302,trunk:345})[type]||0
    group.add(mesh)
   }
 }
 return {time,water,group,road,dry,mud,wet,lamps,glow,posts,edge:t.w}
}
