import {exhaust} from './exhaust.js'
import {cockpit} from './cockpit.js'
import {truckBody} from './truck.js'
import {bodywork} from './bodywork.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {cars,TAU,mix,clamp,rng} from "./sim.mjs"
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js"
export function tex(w,h,draw){
 let c=document.createElement('canvas'); c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
export function vehicle(model,mobile=false,rival=false){
 const lightModel=mobile&&rival
 const truck=model===6,mustang=model===3,id=mustang?0:model%4
 const data=cars[model],usa=id===0,it=id===1,jp=id===2&&!truck
 const group=new T.Group(),body=new T.Group(),wheels=[]
 group.add(body)
 const mat=(color,metalness=.12,roughness=.45)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const R=rng(id+3),pi=Math.PI,{sin,cos}=Math,lights=[]
 const flakeMap=tex(128,128,g=>{
  const im=g.createImageData(128,128),fR=rng(77)
  for(let i=0;i<16384;i++){
   im.data[i*4]=116+Math.round(fR()*24)
   im.data[i*4+1]=116+Math.round(fR()*24)
   im.data[i*4+2]=245
   im.data[i*4+3]=255
  }
  g.putImageData(im,0,0)
 })
 flakeMap.colorSpace=T.NoColorSpace;flakeMap.wrapS=flakeMap.wrapT=T.RepeatWrapping;flakeMap.repeat.set(16,16)
 const paint=new T.MeshPhysicalMaterial({color:model>3?data.color:mustang?0x667042:[0x788346,0xc31308,0xe78112][id],metalness:.58,roughness:.237,normalMap:flakeMap,normalScale:new T.Vector2(.055,.055),clearcoat:1,clearcoatRoughness:.075,side:T.DoubleSide})
 const dark=mat(0x111315,.33,.32),steel=mat(0x908e88,.83,.27),chrome=mat(0xeeeeea,.937,.14),rubber=mat(0x171619,.02,.89),black=mat(0x060606,0,.81),ivory=mat(0xffedd4)
 const glass=new T.MeshPhysicalMaterial({color:0x102128,metalness:.36,roughness:.091,clearcoat:1,clearcoatRoughness:.07,transparent:true,opacity:.803,side:T.DoubleSide,depthWrite:false})
 const headLens=new T.MeshPhysicalMaterial({color:0xffffff,metalness:.08,roughness:.035,clearcoat:1,clearcoatRoughness:.02,transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false})
 const caliperMat=mat(it?0xc91a0d:jp?0xd98614:model===4?0x1b7a78:0xb82414,.55,.28)
 const towMat=mat(0xd82812,.42,.35)
 const accent=it?ivory:dark;dark.side=black.side=ivory.side=T.DoubleSide
 const lens=tex(256,256,g=>{
  let b=g.createRadialGradient(114,113,1,126,126,149)
  b.addColorStop(0,'white');b.addColorStop(.28,'#ffdb78');b.addColorStop(.76,'#cf631a');b.addColorStop(.97,'#371909');b.addColorStop(1,'#160e08')
  g.fillStyle=b;g.fillRect(0,0,256,256)
  for(let i=0;i<256;i+=7){g.fillStyle='#4d24143f';g.fillRect(i,0,2,256);g.fillStyle='#ffffff33';g.fillRect(0,i,256,1)}
 })
 function lamp(c,e,p){return new T.MeshStandardMaterial({color:c,emissive:e,emissiveMap:lens,emissiveIntensity:p,roughness:.16,metalness:.23})}
 const tail=lamp(0x950600,0xff1304,1.1),amber=lamp(0xd75103,0xef5802,.7),head=lamp(0xae7435,0xff9a34,2.1)
 const flare=tex(128,128,g=>{
  let b=g.createRadialGradient(64,64,0,64,64,64)
  for(let [p,c] of [[0,'white'],[.17,'#ffffff83'],[.5,'#ffffff21'],[1,'#ffffff00']])b.addColorStop(p,c)
  g.fillStyle=b;g.fillRect(0,0,128,128)
 })
 function light(x,y,z,size,front){
   let o=new T.Sprite(new T.SpriteMaterial({color:front?0xffbc69:0xff2306,map:flare,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
   o.scale.set(size,size*.81,1);o.position.set(x,y,z);o.userData.front=front;body.add(o);lights.push(o)
 }
 function batch(parent){
  let layers=new Map()
  for(let obj of [...parent.children]){
   if(!obj.isMesh||obj.material.transparent&&obj.material!==headLens)continue
   obj.updateMatrix()
   let g=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone()
   g.applyMatrix4(obj.matrix)
   if(!layers.has(obj.material))layers.set(obj.material,[])
   layers.get(obj.material).push(g);parent.remove(obj);obj.geometry.dispose()
  }
  for(let [m,list] of layers){add(mergeGeometries(list),m,0,0,0,parent);list.forEach(g=>g.dispose())}
 }
 function add(geo,m,x=0,y=0,z=0,parent=body){
  let obj=new T.Mesh(geo,m);obj.position.set(x,y,z);obj.castShadow=!m.transparent&&(!mobile||m===paint||m===rubber||m===dark);obj.receiveShadow=true;parent.add(obj);return obj
 }
 function box(x,y,z,w,h,d,m,r=0,p=body){return add(r?new RoundedBoxGeometry(w,h,d,mobile?1:2,r):new T.BoxGeometry(w,h,d),m,x,y,z,p)}
 function cyl(x,y,z,r,len,m,axis='z',p=body,n=40){
  let o=add(new T.CylinderGeometry(r,r,len,lightModel?Math.min(n,20):n),m,x,y,z,p)
  if(axis==='x')o.rotation.z=pi/2
  if(axis==='z')o.rotation.x=pi/2
  return o
 }
 const shell=(x,y,z,rx,ry,rz,m)=>add(new T.SphereGeometry(1,24,16),m,x,y,z).scale.set(rx,ry,rz)
 function ring(x,y,z,r,t,m,p=body){return add(new T.TorusGeometry(r,t,mobile?5:8,lightModel?20:mobile?36:48),m,x,y,z,p)}
 function curve(points,r,m){
  return add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),Math.max(8,points.length*2),r,6,false),m)
 }
 function grid(nx,ny,fn,m){
  let pos=[],idx=[],uv=[]
  for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
   let k=pos.length/3;pos.push(...fn(i/nx,j/ny));uv.push(j/ny,i/nx)
   if(i&&j)idx.push(k-ny-2,k-1,k,k,k-ny-1,k-ny-2)
  }
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return add(geo,m)
 }
 function trace(fn,r,m,n=17){curve(Array.from({length:n+1},(_,i)=>fn(i/n)),r,m)}
 // Half-length, half-width, axle, crown, windshield, roof limits, rear glass,
 // quarter window cut, fender swell, wheel arch extension and shoulder crease.
 const [l,w,ax,h,front,topA,topB,back,wide,swell,flareOut,crease]=[
  [2.37,.963,1.395,1.356,-.82,-.153,.74,1.59,.245,.074,.034,.018],
  [2.015,.866,1.215,1.395,-.95,-.42,.67,1.245,.16,.056,.021,.012],
  [2.185,.906,1.245,1.315,-.565,.065,.63,1.89,.32,.091,.043,.009],
  [2.415,.963,1.395,1.405,-.87,-.185,.635,1.97,.365,.096,.046,.024],
  [2.285,.991,1.395,1.46,-.93,-.34,.83,1.41,.295,.088,.064,.026],
  [2.07,.89,1.215,1.347,-.855,-.285,.55,1.56,.225,.078,.058,.017],
  [2.53,1.035,1.52,2.035,-.98,-.44,.46,.6]
 ][model]
 const roundel=tex(512,512,g=>{
  g.fillStyle='#fff3cc';g.beginPath();g.arc(256,256,254,0,TAU);g.fill()
  g.strokeStyle='#231e1b';g.lineWidth=7;g.beginPath();g.arc(256,256,240,0,TAU);g.stroke()
  g.fillStyle='#191815';g.textAlign='center';g.font='italic 900 293px sans-serif';g.fillText(data.year%100,256,366,396)
 })
 const decal=new T.MeshStandardMaterial({map:roundel,alphaTest:.55,side:T.DoubleSide,roughness:.39})
 const dirt=tex(1024,256,g=>{
   const grit=rng(1969)
   for(let i=0;i<3300;i++){
    const x=grit()**2,y=grit()**1.55,r=.45+grit()**5*6
    g.fillStyle=grit()<.58?'#ca8c47cc':'#472b13e0'
    g.beginPath();g.ellipse((grit()<.5?x:1-x)*1024,256-y*251,r*1.4,r,-.46,0,TAU);g.fill()
   }
   let grad=g.createLinearGradient(0,0,0,256);grad.addColorStop(0,'#6c462400');grad.addColorStop(.57,'#bb8b5422');grad.addColorStop(1,'#ba925d9c')
   g.fillStyle=grad;g.fillRect(0,0,1024,256)
   for(let i=0;i<7800;i++){
    g.fillStyle=R()<.55?'#d7ae76cf':'#402618bc'
    const r=.42+R()**4*5.3;g.fillRect(1024*R(),256-246*R()**2,r,r*.71)
   }
 })
 const grime=new T.MeshStandardMaterial({map:dirt,transparent:true,depthWrite:false,side:T.DoubleSide,roughness:1})
 const pilot=new T.Group()
 body.add(pilot)
 function movable(fn){
  const start=body.children.length
  fn()
  pilot.add(...body.children.slice(start))
 }
 const bands=[mat(0xf6eec4,.35,.29),mat(0xf69c1a,.41,.31)]
 for(const m of bands)m.side=T.DoubleSide
 if(truck)truckBody({movable,box,ring,cyl,add,grid,curve,trace,light,tex,mat,shell,body,paint,steel,chrome,ivory,dark,black,rubber,glass,head,tail,amber,decal,grime,bands,l,w,ax,mobile,lightModel})
 else coupe()
 function coupe(){
 const bell=(x,k)=>Math.exp(-((x/k)**2))
 const width=z=>w-.043+swell*bell(Math.abs(z)-ax,mustang?.67:.54)-.062*(Math.abs(z)/l)**9
 const hip=z=>.913+.046*z/l-.028*(Math.abs(z)/l)**10+
  (mustang?.079*bell(z-ax,.78)+.067*bell(z+ax,.74)+.038*bell(z-l,.32):
   .057*bell(Math.abs(z)-ax,.54)+(jp?-.118*clamp(-z/l)**3:it?.021:model===4?.041:0))
 const bonnet=(z,u)=>hip(z)+.035*(1-u*u)+
  (mustang?.036*bell(u,.41)*bell(z+1.48,.74):0)+
  .041*bell(Math.abs(u)-.85,.142)*bell(Math.abs(z)-ax,.77)+.022*bell(u,.53)*clamp(-z/l)+
  crease*bell(Math.abs(u)-.51,.079)*bell(z+1.52,.76)
 const topWidth=z=>width(z)-.061
 const arch=z=>{let d=Math.abs(Math.abs(z)-ax);return d<.458?.392+.463*Math.sqrt(1-(d/.458)**2):.285+.108*(z/l)**6}
 function side(z,y,s,offset=0){
  let f=clamp((hip(z)-y)/.62)
  const shoulder=(crease*.67*bell(f-.206,.095)-.008*bell(f-.35,.16))*(1-bell(Math.abs(z)-ax,.73))
  const waist=(mustang?.025:.016)*bell(z,.91)*bell(f-.55,.29)
  return [s*(width(z)+.021*sin(pi*f)-.073*f**4+shoulder-waist+.009*bell(f-.72,.052)+offset),y,z]
 }
 box(0,.355,0,1.38,.268,l*1.86,black,.052)
 grid(lightModel?56:112,lightModel?24:52,(f,u)=>{let z=mix(-l,l,f),x=u*2-1;const cabin=clamp((z-front)*9)*clamp((back-z)*9)*(1-x**8)
  return [x*topWidth(z),bonnet(z,x)-cabin*.36,z]},paint)
 for(let s of [-1,1]){
  grid(112,9,(f,u)=>{
   let z=mix(-l,l,f),a=u*pi*.5
   return [s*(topWidth(z)+.061*sin(a)),hip(z)-.046+(bonnet(z,1)-hip(z)+.046)*cos(a),z]
  },paint)
  grid(lightModel?128:256,lightModel?12:24,(f,u)=>{
   let z=mix(-l,l,f),y=mix(hip(z)-.046,arch(z),u)
   let v=side(z,y,s);v[0]=mix(width(z)*s,v[0],clamp(u*5));return v
  },paint)
  for(let z0 of [-ax,ax]){
   // Pressed arch with a rolled return into the wheel well.
   function lip(f,u){
    const a=f*pi,z=z0+(.458+.088*u)*cos(a),edge=.392+.463*sin(a)
    const y=edge+u*Math.min(.09*sin(a),Math.max(0,hip(z)-.055-edge))
    const p=side(z,y,s)
    const rimWidth=width(z0)+flareOut*.42-.051*cos(a)**2
    p[0]=mix(s*rimWidth,p[0],u*u*(3-2*u))+s*.003
    return p
   }
   grid(52,7,lip,paint)
   trace(f=>lip(f,0),model===4?.014:.006,model===4?dark:chrome,42)
   grid(52,2,(f,u)=>{let [x,y,z]=lip(f,0);return [x-s*.36*u,y-.018*u,z]},black)
   if(model>=4)for(let i=1;i<8;i++)cyl(...lip(i/8,.36),.009,.014,steel,'x',body,8)
   cyl(s*.603,.392,z0,.449,.063,black,'x')
  }
  let start=-ax+.47,end=ax-.47
  trace(f=>side(mix(start,end,f),.352,s,.009),.014,chrome)
  trace(f=>side(mix(start,end,f),.386,s,.007),.014,accent)
  for(let z of [Math.max(start,front+.12),Math.min(end-.05,topB+.13)]){
   trace(f=>side(z-.025*sin(f*pi),mix(.369,hip(z)-.055,f),s,.003),.005,black)
  }
  trace(f=>{let z=mix(-l+.05,front+.06,f),u=.74;return [s*topWidth(z)*u,bonnet(z,u)+.002,z]},.004,dark)
  if(!usa)grid(52,5,(f,v)=>{let z=mix(-l+.035,front,f),u=.18+v*.145;return [s*topWidth(z)*u,bonnet(z,u)+.003,z]},accent)
 }
 const visorGlass=mat(0x82959b,.89,.065)
 const roofW=w-(it?.221:mustang?.245:.27),glassW=w-.134
 function roof(f,u){
  let z=mix(topA,topB,f),x=u*2-1
  return [x*(roofW+.018*sin(f*pi)),h-.024*x*x-.027*x**8-.033*(2*f-1)**2,z]
 }
 function screen(f,u,rear){
  const x=u*2-1,z0=rear?back:front,z1=rear?topB:topA,z=mix(z0,z1,f)
  const y0=bonnet(z0,x*glassW/topWidth(z0))
  return [x*mix(glassW,roofW,f),mix(y0,h-.033-.024*x*x-.027*x**8,f)+(rear?.039:.023)*sin(f*pi),z+(rear?1:-1)*.059*(1-x*x)*sin(f*pi)]
 }
 grid(24,30,roof,paint)
 for(let rear of [false,true]){
  const inset=rear?(mustang?.118:jp?.091:.065):0
  grid(22,34,(f,u)=>screen(f,mix(inset,1-inset,u),rear),glass)
  if(rear)for(const dir of [-1,1]){
   const panel=(f,u)=>screen(f,.5+dir*(.5-inset*u),true)
   grid(22,7,panel,paint)
   trace(f=>panel(f,1),.012,chrome)
  }
  for(let f of [0,1])trace(u=>screen(f,u,rear),.014,chrome)
  trace(f=>screen(f,mix(inset,1-inset,.02),rear),.011,black)
  trace(f=>screen(f,mix(inset,1-inset,.98),rear),.011,black)
  trace(u=>screen(.025,mix(inset,1-inset,u),rear),.013,black)
  trace(u=>screen(.975,mix(inset,1-inset,u),rear),.012,black)
  if(rear)for(let j=0;j<10;j++)trace(u=>screen(.075+j*.087,mix(inset,1-inset,u),true),.0016,steel)
 }
 for(let s of [-1,1]){
  function P(f,u){
   let A=screen(u,s>0?1:0,false),B=screen(u,s>0?1:0,true)
   const z=mix(A[2],B[2],f)
   const baseZ=mix(front,back,f),sill=bonnet(baseZ,glassW/topWidth(baseZ))
   const crown=h-.051-.033*(2*f-1)**2
   return [mix(A[0],B[0],f)+s*.018*sin(pi*f)*u,mix(sill,crown,u)+mix(.023,.039,f)*sin(pi*u),z]
  }
  const cut=u=>1-wide+.045*sin(pi*u)
  grid(24,16,(f,u)=>P(f*cut(u),u),glass)
  grid(16,16,(f,u)=>P(mix(cut(u),1,f),u),paint)
  for(let f of [0,1]){
   trace(u=>P(f,u),.032,paint);trace(u=>{let v=P(f,u);v[0]+=s*.032;return v},.009,chrome)
  }
  for(let u of [0,1])trace(f=>P(f,u),.015,chrome)
  trace(f=>{let v=P(f,1);v[0]+=s*.009;v[1]+=.008;return v},.006,chrome)
  trace(u=>P(mustang?.509:it?.611:.575,u),.017,black)
  trace(u=>P(cut(u),u),.012,chrome)
  if(usa)for(let k=0;k<5;k++)trace(f=>{let p=P(mix(cut(.21+k*.102)+.04,.926,f),.21+k*.102);p[0]+=.013*s;return p},.016,dark)
  let z=it?.29:.51
  box(...side(z,.815,s,.004),.014,.044,.208,black,.006)
  box(...side(z,.815,s,.02),.036,.025,.182,chrome,.012);cyl(...side(z,.764,s,.01),.018,.015,chrome,'x',body,12)
  cyl(...side(z,.815,s,.038),.008,.006,steel,'x',body,10)
  if(!mustang&&s===1){
   const fz=ax-.08,fy=hip(fz)-.135
   cyl(...side(fz,fy,s,.004),.054,.012,black,'x',body,18)
   ring(...side(fz,fy,s,.009),.049,.005,chrome).rotation.y=pi/2
   cyl(...side(fz,fy,s,.01),.036,.008,steel,'x',body,16)
  }
  let Z=front+.24
  curve([[s*(w-.07),.91,Z],[s*(w+.032),1.01,Z-.02],[s*(w+.104),1.025,Z]],.014,chrome)
  if(mustang){
   shell(s*(w+.093),1.034,Z-.003,.088,.081,.068,chrome)
   ring(s*(w+.093),1.034,Z+.033,.074,.006,steel)
   cyl(s*(w+.093),1.034,Z+.034,.069,.004,visorGlass)
  }else{
  box(s*(w+.093),1.028,Z,.177,.108,.128,usa?chrome:paint,.051)
  box(s*(w+.093),1.028,Z+.059,.152,.084,.012,steel,.006)
  }
  box(s*.371,.926,.306,.405,.391,.16,black,.078).rotation.x=.17
  box(s*.371,1.116,.338,.245,.17,.135,dark,.056)
 }
 // Helmet, harness and roll cage.
 const visor=mat(0x111517,.72,.09)

 movable(()=>{
 shell(-.37,.958,.084,.228,.206,.149,dark)
 shell(-.37,1.132,.04,.134,.148,.145,ivory)
 shell(-.37,1.148,-.031,.129,.066,.101,visor)
 })
 for(let s of [-1,1]){
  movable(()=>{
  curve([[-.37+s*.131,1.035,.083],[-.37+s*.172,.984,-.041],[-.37+s*.117,1.012,front+.374]],.045,dark)
  shell(-.37+s*.116,1.021,front+.358,.04,.051,.044,black)
  })
  curve([[s*.559,.92,.68],[s*.55,1.168,.56],[s*.455,1.205,.52],[0,1.219,.52]],.021,steel)
  curve([[s*.51,.955,back-.22],[-s*.47,1.185,.601]],.018,steel)
 }
 box(0,1.188,topA+.056,.259,.062,.04,dark,.016)
 box(0,1.14,topA+.048,.024,.06,.024,dark,.006)
 box(0,1.11,topA+.042,.21,.052,.024,dark,.01)
 box(0,1.11,topA+.055,.192,.042,.004,visorGlass)
 movable(()=>{
 box(0,.969,front+.178,1.37,.089,.29,dark,.04)
 ring(-.36,.98,front+.358,.127,.016,dark).rotation.x=-.28
 })
 for(let i=0;i<2;i++){
  const u0=.24+.36*i,base=screen(.01,u0,false),mid=screen(.14,u0+.11,false),tip=screen(.21,u0+.3,false)
  cyl(base[0],base[1]+.005,base[2]-.015,.016,.022,dark,'y',body,10)
  curve([[base[0],base[1]+.012,base[2]-.01],mid,[mid[0]+.04,mid[1]+.008,mid[2]-.008]],.007,dark)
  curve([[mid[0]-.11,mid[1]-.018,mid[2]+.014],mid,tip],.006,black)
 }
 if(!lightModel)for(let k=-6;k<=6;k++)if(Math.abs(k)>1){
  const x=k*.075,z=front-.07,y=bonnet(z,x/topWidth(z))+.003
  box(x,y,z,.042,.005,.052,dark,.002)
 }
 if(mustang){
  // Ram-air inlet, black hood panel and retaining pins.
  grid(58,24,(f,v)=>{
   const z=mix(-l+.018,front-.014,f),x=(v-.5)*(.63+.23*f)
   return [x*topWidth(z),bonnet(z,x)+.005,z]
  },dark)
  // Taper the scoop into the running surface of the hood.
  const scoop=(f,u)=>{
   const x=2*u-1,z=-1.959+.972*f
   const y=bonnet(z,0)
   return [.322*x*(1-.25*f),mix(1.094,y+.006,f*f)-.018*x*x-.087*x**12,z]
  }
  grid(28,36,scoop,dark)
  grid(8,36,(f,u)=>{const [x,y,z]=scoop(0,u);return [x,mix(.97,y,f),z]},dark)
  box(0,1.041,-1.963,.539,.072,.027,black,.013)
  box(0,1.038,-1.976,.016,.079,.008,steel,.003)
  for(let s of [-1,1]){
   const x=s*.469,z=-2.115,y=bonnet(z,x/topWidth(z))
   cyl(x,y+.008,z,.039,.012,chrome,'y')
   cyl(x,y+.026,z,.011,.04,steel,'y')
   ring(x,y+.036,z,.018,.003,chrome).rotation.x=pi/2
   curve([[x,y+.03,z],[x+s*.044,y+.042,z-.045],[x+s*.073,y+.009,z-.116]],.002,steel)
  }
 }else if(usa){
  box(0,.979,-1.45,.49,.077,.87,dark,.036)
  box(0,1.012,-1.68,.479,.09,.457,dark,.041)
  box(0,1.013,-1.906,.423,.054,.009,black,.004)
 }
 // Recessed grille, polished bumpers, individual lenses and reverse lights.
 for(let s of [-1,1]){
  const rear=s>0,z=l*s,y=rear?.722:(jp?.601:.662),W=width(z)*2
  box(0,(hip(z)+.346)*.5,z-.06*s,W,hip(z)-.346,.17,paint,.065)
  if(!mustang||rear)box(0,y,z+.009*s,W-.066,rear?.316:.293,.093,chrome,.041)
  box(0,y,z+.033*s,mustang&&!rear?1.535:W-.094,rear?.286:.27,.071,black,.035)
  if(!rear){
   const meshMetal=mat(0x272421,.57,.39),radMat=mat(0x3a3d42,.72,.45)
   box(0,y,z-.036,mustang?1.18:W-.34,.18,.024,radMat)
   for(let r=-3;r<=3;r++)box(0,y+.022*r,z-.049,mustang?1.14:W-.38,.004,.006,steel)
   for(let i=-4;i<=4;i++)box(0,y+.027*i,z-.07,mustang?1.405:W-.164,.005,.014,meshMetal)
   if(mustang){
    // Radiused nose returns from the chrome lip to the inset grille.
    const rimPoint=(f,u)=>{
     const a=TAU*f,c=cos(a),v=sin(a)
     const x=Math.sign(c)*Math.abs(c)**.34,dy=Math.sign(v)*Math.abs(v)**.64
     return [x*(.808+.037*u),y+dy*(.151+.047*u)+.007*(1-x*x),z-.126+.098*u*u+.016*x*x]
    }
    grid(108,8,rimPoint,paint)
    grid(108,3,(f,u)=>{const p=rimPoint(f,0);p[2]+=.064*u;return p},dark)
    trace(f=>rimPoint(f,0),.012,chrome,108)
    for(const q of [-1,1]){
     box(q*.336,.35,z-.045,.486,.098,.06,black,.028)
     box(q*.75,.365,z-.049,.133,.063,.061,amber,.014)
     box(q*.825,.543,z+.202,.026,.061,.164,amber,.01)
    }
   }
   for(let j=-15;j<=15;j++)box(j*.046,y,z-.074,.006,.232,.012,dark)
  }
  let Y=rear?.483:jp?.401:.448
  // One continuous wraparound bumper, with a bullnose cross section.
  const bumper=(f,u)=>{
   const x=2*f-1,a=u*TAU
   return [x*(W*.5+.018),Y+.05*sin(a),z+s*(.068+.079*cos(a)-.181*x**10)]
  }
  chrome.side=T.DoubleSide
  grid(64,14,bumper,chrome)
  for(let q of [-1,1]){
   box(q*(W/2-.016),Y,z-s*.1,.071,.084,.348,chrome,.034)
   box(q*(W/2-.2),Y,z+s*.14,.036,.031,.019,dark,.008)
   box(q*(W/2-.206),Y-.099,z+s*.033,.137,.051,.021,rear?ivory:amber,.01)
  }
 }
 grid(56,12,(f,u)=>{
  const x=2*f-1,a=u*TAU
  return [x*(width(-l)-.032),.307+.032*sin(a)+.026*x**6,-l+.064+.154*cos(a)+.086*x**6]
 },dark)
 for(let s of [-1,1]){
  let z=s*l,y=hip(z)
  grid(3,45,(u,f)=>{let x=f*2-1;return [x*topWidth(z),mix(y-.07,bonnet(z,x),u),z+s*.004]},paint)
  trace(f=>{let x=f*2-1;return [x*topWidth(z),bonnet(z,x),z]},.007,chrome)
 }
 for(let s of [-1,1]){
  for(let j=0;j<(jp?1:2);j++){
   const x=s*(width(-l)-.201-j*.24),y=jp?.605:.663
   cyl(x,y,-l-.081,.126,.082,dark)
   ring(x,y,-l-.123,.112,.013,chrome)
   cyl(x,y,-l-.096,.106,.024,chrome)
   shell(x,y,-l-.104,.055,.055,.022,head)
   for(let k=-4;k<=4;k++){
    let len=Math.sqrt(.098**2-(k*.019)**2)
    box(x+k*.019,y,-l-.136+.009*(k/4)**2,.0016,len*2,.002,steel)
   }
   ring(x,y,-l-.124,.095,.004,steel)
   shell(x,y,-l-.124,.103,.103,.026,headLens)
   light(x,y,-l-.159,.53,true)
  }
  if(usa){
   for(let j=0;j<3;j++){
    let x=s*(w-.251-j*.125)
    box(x,.724,l+.079,.107,.239,.045,chrome,.019)
    box(x,.724,l+.101,.081,.216,.026,tail,.013)
    for(let i=0;i<7;i++)box(x,.646+i*.026,l+.115,.08,.003,.004,dark)
    light(x,.724,l+.13,.46,false)
   }
  }else if(it)for(let j=0;j<2;j++){
    let x=s*(w-.239-j*.223)
    cyl(x,.719,l+.083,.104,.049,dark)
    ring(x,.719,l+.106,.097,.009,chrome);cyl(x,.719,l+.112,.088,.024,j===0?tail:amber)
    ring(x,.719,l+.13,.052,.005,steel);light(x,.719,l+.144,.52,false)
  }else{
    let x=s*(w-.427)
    box(x,.729,l+.078,.462,.16,.046,chrome,.017)
    box(x,.729,l+.105,.424,.134,.021,tail,.009)
    box(x,.709,l+.117,.44,.016,.006,dark)
    box(x+.151*s,.758,l+.12,.089,.063,.007,amber)
    light(x,.73,l+.14,.61,false)
  }
  let X=s*(w-.351)
  for(let [r,len,m,d] of [[.067,.42,steel,-.056],[.061,.011,black,.158]])cyl(X,.304,l+d,r,len,m)
  ring(X,.304,l+.162,.063,.005,chrome)
 }
 if(mustang){
  box(0,.367,l+.013,1.45,.156,.112,paint,.042)
  // Central fuel cap and chrome surround under the trunk lettering.
  cyl(0,.656,l+.084,.097,.038,steel)
  ring(0,.656,l+.109,.086,.009,chrome)
  cyl(0,.656,l+.109,.073,.01,black)
  ring(0,.656,l+.119,.061,.003,chrome)
  for(let i=-1;i<=1;i++)box(.024*i,.656,l+.122,.019,.071,.005,[amber,ivory,visorGlass][i+1]).rotation.z=-.23
  for(let x of [-.347,.347])cyl(x,.36,l+.069,.032,.024,ivory)
 }
 if(jp){
  box(0,.995,l-.034,1.718,.048,.198,dark,.017).rotation.x=-.34
  for(let x of [-.621,.621])box(x,.954,l-.066,.041,.137,.123,dark,.009)
 }
 if(usa){
  const deck=(f,u)=>{
   const x=u*2-1,z=l-.24+.242*f
   return [x*topWidth(z),bonnet(z,x)+.003+(mustang?.066:.045)*f*f*(1-x**6),z]
  }
  grid(12,44,deck,paint)
  grid(4,44,(f,u)=>{const p=deck(1,u);p[1]=mix(hip(l)-.02,p[1],f);p[2]+=.006;return p},paint)
  trace(u=>deck(1,u),.006,chrome,44)
 }
 const emblem=tex(512,96,g=>{
  g.fillStyle='#f5eee0';g.textAlign='center';g.font='italic 900 68px sans-serif';g.fillText(data.name.split(' ')[0].toUpperCase().split('').join(' '),256,73,492)
 })
 const badge=new T.MeshBasicMaterial({map:emblem,alphaTest:.5})
 add(new T.PlaneGeometry(.507,.084),badge,0,.815,l+.072)
 const plate=tex(480,156,g=>{
  g.fillStyle='#18181b';g.fillRect(0,0,480,156);g.fillStyle='#ffd590';g.lineWidth=5;g.strokeStyle='#d1aa66';g.strokeRect(6,6,468,144)
  g.textAlign='center';g.font='bold 25px sans-serif';g.fillText('BAJA CALIFORNIA',240,36)
  g.font='900 107px monospace';g.fillText(mustang?'BOSS 429':'BS – 0'+data.year%100,240,131,413)
  for(let x of [28,452])for(let y of [28,128]){g.beginPath();g.arc(x,y,6,0,TAU);g.fill()}
 })
 const plateY=mustang?.369:.653
 box(0,plateY,l+.081,.465,.169,.025,chrome,.009)
 add(new T.PlaneGeometry(.452,.147),new T.MeshStandardMaterial({map:plate,roughness:.47}),0,plateY,l+.096)
 for(let s of [-1,1]){
  if(mustang){
   const mark=tex(256,160,g=>{g.fillStyle='#f3e7ce';g.font='italic 900 66px sans-serif';g.textAlign='center';g.fillText('BOSS',128,72);g.fillText('429',128,139)})
   grid(10,14,(v,u)=>side(-.81-(u-.5)*s*.174,.64+(v-.5)*.122,s,.012),new T.MeshBasicMaterial({map:mark,side:T.DoubleSide,alphaTest:.44}))
   const scoopSide=(f,u)=>side(.758+.318*f+.032*u,.787+.094*(2*u-1)*(1-.49*f),s,.005+.064*(1-f)**2*sin(pi*u)**.45)
   grid(16,16,scoopSide,paint)
   grid(6,16,(f,u)=>{const p=scoopSide(0,u);p[0]=mix(side(p[2],p[1],s)[0],p[0],f);return p},black)
   trace(u=>scoopSide(0,u),.005,chrome)
   trace(f=>side(-.916+f*1.825,.307,s,.016),.014,chrome)
  }
  grid(28,24,(v,u)=>side(.022-(u-.5)*s*.47,.642+(v-.5)*.47,s,.005),decal)
 }
 for(let s of [-1,1]){
  let o=grid(14,72,(v,u)=>side((2*u-1)*(ax-.467),mix(.304,.84,v),s,.012),grime)
  o.renderOrder=2
  for(const z0 of [-ax,ax]){
   const lip=grid(12,54,(v,u)=>{
    const a=.11+u*(pi-.22),z=z0+.458*cos(a)
    return side(z,mix(.392+.463*sin(a),hip(z)-.054,v),s,.012)
   },grime)
   lip.renderOrder=2
  }
 }
 // Road film on both lower valances, with clearance for the rear plate.
 for(const side of [-1,1]){
  const panel=grid(8,64,(v,u)=>{
   const x=(u-.5)*(2*width(l)-.13)
   return [x,.348+.095*v,side*(l+.031-.057*Math.abs(2*u-1)**8)]
  },grime)
  panel.renderOrder=2
 }
 // Brake ducts, fasteners, and brushed exhaust surrounds.
 for(const sign of [-1,1]){
  const x=sign*(w-.351)
  ring(x,.304,l+.139,.069,.004,steel)
  for(const u of [-1,1])cyl(sign*.746,.487,l+.141,.009,.009,steel,'z',body,8).position.x+=u*.025
  if(mustang){
   for(let j=0;j<3;j++){
    const z=.744+.053*j
    trace(f=>side(z-.032*f,.498+.127*f,sign,.014),.009,dark,8)
    trace(f=>side(z+.01-.032*f,.498+.127*f,sign,.016),.0035,chrome,8)
   }
   trace(f=>{const z=mix(.49,l-.045,f);return [sign*topWidth(z)*.91,bonnet(z,.91)+.003,z]},.0035,dark,32)
  }
 }
 if(!lightModel){
  for(const s of [-1,1]){
   const fz=ax+.43,fx=s*(width(ax)-.14)
   box(fx,.245,fz,.25,.24,.014,black,.005).rotation.x=-.14
   box(fx,.345,fz-.008,.23,.022,.016,steel,.004)
  }
  ring(-.44,.27,-l-.08,.042,.008,towMat).rotation.x=pi/2
  ring(.44,.27,l+.08,.042,.008,towMat).rotation.x=pi/2
 }
 if(model===4){
  for(const s of [-1,1]){
   curve([[s*.74,.3,-l-.16],[s*.72,.58,-l-.21],[s*.58,.64,-l-.21],[0,.64,-l-.21]],.037,steel)
   cyl(s*.24,.67,-l-.246,.133,.088,chrome)
   cyl(s*.24,.67,-l-.295,.12,.016,head)
   box(s*.47,h+.03,.16,.034,.055,.77,dark)
  }
  for(let j=-2;j<=2;j++)box(0,h+.06,.14+j*.17,1.13,.036,.048,steel)
 }
 if(model===5){
  for(const s of [-1,1]){
   for(let j=0;j<2;j++)cyl(s*(.16+j*.263),.545,-l-.163,.109,.047,head)
   box(s*.63,.28,ax+.395,.36,.31,.035,tail)
  }
  box(0,1.01,l-.05,1.62,.09,.23,paint,.035)
 }
 // Two lacquered stripes follow the bonnet, roof and lower door swage.
 for(const sign of [-1,1])for(const [i,band] of bands.entries()){
  const u0=i?.535:.39,span=i?.032:.12
  grid(36,4,(a,b)=>{
   const z=mix(-l+.014,front-.014,a),u=u0+span*b
   return [sign*u*topWidth(z),bonnet(z,u)+.009,z]
  },band)
  grid(18,3,(a,b)=>{const p=roof(a,.5+sign*(u0+span*b)*.5);p[1]+=.006;return p},band)
  grid(44,3,(a,b)=>{
   const z=(a*2-1)*(ax-.477)
   return side(z,(i?.479:.405)+b*(i?.013:.061),sign,.01)
  },band)
  grid(28,4,(a,b)=>{
   const z=mix(back+.01,l-.035,a),u=u0+span*b
   const lip=usa?(mustang?.066:.045)*clamp((z-l+.24)/.242)**2*(1-u**6):0
   return [sign*u*topWidth(z),bonnet(z,u)+lip+.01,z]
  },band)
 }
 }
 const radius=truck?.487:mustang?.404:.382
 // Tire tread, bead rings, ventilated brake disc, wheel nuts and inset spokes.
 const sidewall=tex(512,512,g=>{
  g.translate(256,256);g.textAlign='center';g.font='900 23px sans-serif';g.fillStyle='#e6cf9f'
  for(let [word,angle] of [['B A J A   R A L L Y',0],['A L L   T E R R A I N',pi]]){
   for(let i=0;i<word.length;i++){
    g.save();g.rotate(angle+(i-(word.length-1)/2)*.072);g.fillText(word[i],0,-201);g.restore()
   }
  }
 })
 const tireInk=new T.MeshStandardMaterial({map:sidewall,bumpMap:sidewall,bumpScale:.008,alphaTest:.46,roughness:.79})
 const alloy=mat(it?0xeac983:jp?0xaaa69a:0x908b81,.84,.25)
 const blurTex=tex(256,256,g=>{
  const b=g.createRadialGradient(128,128,22,128,128,124)
  b.addColorStop(0,'rgba(40,40,42,0)');b.addColorStop(.26,'rgba(175,175,170,.42)');b.addColorStop(.68,'rgba(150,150,145,.55)');b.addColorStop(.92,'rgba(30,30,32,.3)');b.addColorStop(1,'rgba(0,0,0,0)')
  g.fillStyle=b;g.beginPath();g.arc(128,128,124,0,TAU);g.fill()
  for(let r=36;r<118;r+=9){g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=1.5;g.beginPath();g.arc(128,128,r,0,TAU);g.stroke()}
 })
 const blurMat=new T.MeshStandardMaterial({map:blurTex,transparent:true,opacity:0,roughness:.35,metalness:.75,depthWrite:false,side:T.DoubleSide})
 for(let s of [-1,1])for(let z of [-ax,ax]){
  let hub=new T.Group();hub.position.set(s*(w-.098),.382,z);group.add(hub)
  let tire=new T.Group();hub.add(tire)
  const blur=add(new T.CircleGeometry(.218,32),blurMat,s*.186,0,0,tire)
  blur.rotation.y=s*pi/2
  wheels.push({hub,tire,front:z<0,blur})
  hub.position.y=radius
  if(mustang||truck)tire.scale.set(truck?1.27:1.04,radius/.38,radius/.38)
  if(truck)for(let j=0;j<26;j++){
   const a=TAU*j/26
   box(0,.373*cos(a),.373*sin(a),.241,.039,.045,rubber,0,tire).rotation.set(a,j%2?.24:-.24,0)
   cyl(s*.173,.215*cos(a),.215*sin(a),.009,.014,steel,'x',tire,6)
  }
  function rim(y,r,t,m){ring(s*y,0,0,r,t,m,tire).rotation.y=pi/2}
  cyl(0,0,0,.374,.226,rubber,'x',tire,64)
  rim(.087,.317,.057,rubber);rim(.119,.264,.027,rubber)
  for(let j of [0,1,2])rim(.143,.292+j*.012,.003,dark)
  if(!lightModel)for(let j=0;j<38;j++)for(let k of [-1,1]){
   const a=TAU*(j+.18*k)/38
   box(k*.042,.374*cos(a),.374*sin(a),.092,.024,.042,rubber,0,tire).rotation.set(a,.28*k,0)
   const b=a+.04*k
   box(k*.113,.356*cos(b),.356*sin(b),.072,.034,.044,rubber,0,tire).rotation.set(a,.12*k,-.44*k)
  }
  cyl(s*.108,0,0,.241,.077,black,'x',tire)
  cyl(s*.141,0,0,.104,.026,dark,'x',tire)
  cyl(s*.148,0,0,.171,.019,steel,'x',tire)
  if(!lightModel){
   const calA=z<0?.48:-.48,calR=.138
   box(s*.142,calR*cos(calA),calR*sin(calA),.046,.088,.054,caliperMat,.012,hub).rotation.x=calA
   box(s*.148,calR*cos(calA),calR*sin(calA),.022,.054,.032,steel,.004,hub).rotation.x=calA
   batch(hub)
  }
  rim(.16,.234,.007,steel);rim(.148,.223,.018,chrome);rim(.166,.204,.006,alloy)
  let n=it?8:jp?6:5
  for(let j=0;j<n;j++){
   let a=TAU*j/n
   box(s*.168,.126*cos(a),.126*sin(a),.041,.169,it?.045:.068,alloy,.009,tire).rotation.x=a
   if(usa)box(s*.19,.138*cos(a),.138*sin(a),.009,.117,.038,dark,.003,tire).rotation.x=a
  }
  cyl(s*.168,0,0,.079,.052,alloy,'x',tire);cyl(s*.193,0,0,.042,.019,dark,'x',tire)
  rim(.2,.036,.005,chrome)
  for(let j=0;j<5;j++)cyl(s*.2,.059*cos(j*TAU/5),.059*sin(j*TAU/5),.011,.019,chrome,'x',tire,6)
  add(new T.PlaneGeometry(.778,.778),tireInk,s*.149,0,0,tire).rotation.y=s*pi/2
  if(!lightModel)for(let j=0;j<16;j++){
   const a=TAU*j/16
   cyl(s*.159,.145*cos(a),.145*sin(a),.007,.004,black,'x',tire,6)
  }
  batch(tire)
 }
 batch(pilot)
 batch(body)
 const wing=new T.Group();body.add(wing);wing.visible=false
 if(truck)wing.position.y=.31
 box(0,1.145,l-.165,1.75,.052,.25,dark,.021,wing).rotation.x=-.16
 for(const sign of [-1,1]){
  box(sign*.53,1.035,l-.16,.043,.23,.109,steel,.01,wing)
  box(sign*.864,1.145,l-.165,.032,.15,.27,dark,.015,wing)
 }
 batch(wing)
 const deform=bodywork(body,l,w,paint,lights)
 const flame=rival?null:exhaust(body,truck,l,w)
 const cabin=rival?null:cockpit(body,front,truck,tex)
 const base=paint.color.clone(),rimBase=alloy.color.clone()
 function customize(g={}){
  paint.color.copy(base);alloy.color.copy(rimBase)
  if(g.paint)paint.color.set([0,0xb92311,0x1c4ea5,0xffe9b6,0x171717,0x116454][g.paint])
  if(g.rim)alloy.color.set([0,0xeab15e,0x292933,0xeeeeee][g.rim])
  decal.visible=g.decal!==2;decal.color.set(g.decal===1?0xffb220:0xffffff)
  const colors=[[0,0],[0xfff3d7,0xffa222],[0x14151a,0xc5220c],[0x123578,0x3daecf]][g.livery]||[0,0]
  bands.forEach((m,i)=>{m.visible=!!g.livery;m.color.set(colors[i])})
  wing.visible=!!g.wing
 }
 customize()
 const shadowMap=tex(256,256,g=>{
  const im=g.createImageData(256,256)
  for(let i=0;i<65536;i++){
   const u=(i%256-128)/128,v=((i>>8)-128)/128,d=(u**4+v**4)**.25
   im.data[i*4+3]=Math.round(223*clamp((1-d)*2.3))
  }
  g.putImageData(im,0,0)
 })
 const shadow=add(new T.PlaneGeometry(3.21,2*l+1.72),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}),0,.038,0,group)
 shadow.rotation.x=-pi/2
 return {group,body,pilot,cabin,flame,deform,wheels,tail,ax,l,w,h,radius,truck,lights,paint,glass,customize,shadow,grime}
}
