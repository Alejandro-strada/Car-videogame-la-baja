import * as T from 'three'
import {tex} from './car.js'
import {rng,TAU} from './sim.mjs'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
let R=rng(473)
export function cliff(detail){
 const o=new T.SphereGeometry(1,detail,detail*.67|0),a=o.attributes.position,uv=o.attributes.uv
 for(let i=0;i<a.count;i++){
   let x=a.getX(i),y=a.getY(i),z=a.getZ(i)
   let power=v=>Math.sign(v)*Math.pow(Math.abs(v),.61)
   let n=.92+.076*Math.sin(x*8+y*2)*Math.sin(z*11-y*3)+.061*Math.cos(y*29+z*2)+.043*Math.sin(16*x+34*z)
   // Keep sharp strata on the walls, soften vertical displacement at the crest.
   const height=.98+.042*Math.sin(4*x+3*z)+.034*Math.cos(7*z-2*x)+.18*(n-.92)
   a.setXYZ(i,n*power(x)*(1-y*.175)+y*.112,height*power(y),n*power(z)*(1-y*.194))
   uv.setXY(i,uv.getX(i)*(detail>14?6:2),uv.getY(i)*(detail>14?3:1))
 }
 o.computeVertexNormals();return o
}
export function cactus(mobile=false){
 const sides=mobile?7:12
 const pieces=[]
 function limb(points,r){
  let p=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)))
  let tube=new T.TubeGeometry(p,mobile?8:12,r,sides,false)
  const top=new T.SphereGeometry(r,sides,mobile?4:6).translate(...points.at(-1))
  pieces.push(tube,top)
 }
 limb([[0,-.04,0],[0,.32,0],[.012,.68,.004],[.009,.975,.007]],.033)
 limb([[0,.363,0],[.099,.38,.004],[.146,.444,.008],[.151,.693,.017]],.024)
 limb([[0,.543,0],[-.086,.569,.021],[-.112,.613,.028],[-.129,.826,.033]],.022)
 limb([[0,.24,0],[-.02,.264,-.086],[-.041,.319,-.124],[-.05,.507,-.14]],.018)
 return mergeGeometries(pieces)
}
export function cactusMat(){
 R=rng(371)
 const map=tex(256,512,g=>{
  for(let i=0;i<16;i++){
   let v=i*16,b=g.createLinearGradient(v,0,v+16,0)
   b.addColorStop(0,'#4a5633');b.addColorStop(.58,'#e7dd8e');b.addColorStop(1,'#777c47')
   g.fillStyle=b;g.fillRect(v,0,16,512)
   g.fillStyle='#ffe6a8'
   for(let j=0;j<70;j++)g.fillRect(v+8,j*7.6+R(),2,2)
  }
 })
 map.center.set(.5,.5);map.rotation=Math.PI/2
 return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.004,roughness:.86})
}
function foliage(kind,snow){
 const pine=kind==='pine',grass=kind==='grass'
 return tex(512,512,g=>{
  g.lineCap='round'
  if(grass){
   for(let i=0;i<368;i++){
    let x=256+(R()-.5)*220,end=x+(R()-.5)*249,y=42+R()*393
    g.strokeStyle=['#877244','#dec17b','#77502f','#f6db9e','#a7995c'][i%5];g.lineWidth=1+R()*3
    g.beginPath();g.moveTo(x,512);g.quadraticCurveTo(x+(end-x)*.31,y+80,end,y);g.stroke()
    if(R()<.4){g.lineWidth=4;g.beginPath();g.moveTo(end,y);g.lineTo(end+(end-x)*.135,y-27);g.stroke()}
   }
  }else if(pine){
   function twig(x,y,dx,dy,size){
    g.strokeStyle=snow&&size<=1?(R()<.71?'#e4f2fc':'#93b7cc'):size>1?'#564320':R()<.47?'#688050':'#354d34'
    g.lineWidth=size*1.35+.7;g.beginPath();g.moveTo(x,y);g.lineTo(x+dx,y+dy);g.stroke()
    if(size>0)for(let k=0;k<11;k++){
     let a=(k+R())/11
     twig(x+a*dx,y+a*dy,dx*(.07+R()*.19)+(R()-.5)*16,(R()-.61)*Math.abs(dx)*.53-6,size-1)
    }
   }
   g.fillStyle='#4a3525';g.fillRect(252,16,9,496)
   for(let j=0;j<91;j++){
    let f=j/92
    twig(256,10+405*f,(j%2?1:-1)*(11+Math.pow(f,.81)*190)*(.54+.47*R()),5+37*f*R(),2)
   }
  }else{
   function branch(x,y,a,len,depth){
    let X=x+Math.sin(a)*len,Y=y-Math.cos(a)*len
    g.lineWidth=.9+depth*1.46;g.strokeStyle=depth>2?'#614630':'#998354'
    g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
    if(depth>0)for(let j=0;j<3;j++)branch(X,Y,a+.94*(R()-.5),len*(.53+.33*R()),depth-1)
    else for(let j=0;j<10;j++){
     g.fillStyle=kind==='blossom'?['#ffa2bc','#ffcfee','#fff0ec','#dc668d'][j%4]:['#9e9e62','#5e673a','#aeb065','#d0b976'][j%4]
     g.beginPath();g.ellipse(X+R()*27-13,Y+R()*22-13,2+R()*2,4+R()*4,R()*3,0,TAU);g.fill()
    }
   }
   for(let i=-4;i<=4;i++)branch(256,515,i*.25,98+R()*34,4)
  }
  g.globalCompositeOperation='source-atop'
  let b=g.createLinearGradient(0,0,0,512);b.addColorStop(0,'#10060000');b.addColorStop(.76,'#140e002d');b.addColorStop(1,'#1a0e00c9');g.fillStyle=b;g.fillRect(0,0,512,512)
 })
}
export function vegetation(kind,snow=false){
 R=rng(473+kind.length*27)
 const pieces=[],count=kind==='pine'?5:3
 for(let i=0;i<count;i++){
   let g=new T.PlaneGeometry(1,1,3,5),p=g.attributes.position
   for(let j=0;j<p.count;j++)p.setZ(j,(R()-.5)*.148)
   g.rotateY(i*Math.PI/count);pieces.push(g)
 }
 const m=new T.MeshLambertMaterial({map:foliage(kind,snow),alphaTest:.37,side:T.DoubleSide,alphaToCoverage:true})
 m.emissiveMap=m.map;m.emissive.set(0xffedcb);m.emissiveIntensity=snow?.12:.22
 return {geo:mergeGeometries(pieces),mat:m}
}
