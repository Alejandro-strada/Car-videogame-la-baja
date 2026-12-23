import * as T from 'three'
import {clamp} from './sim.mjs'
import {raceOrder} from './race.mjs'
import {SECTORS} from './lap-clock.mjs'

// The navigation camera shares terrain and instances with the driving scene.
// No second WebGL context or full-resolution readback is needed.
export function navigation(renderer,mobile=false){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,2,500)
 const sun=new T.DirectionalLight(0xffedcf,2.45)
 sun.position.set(4,5,2);scene.add(sun,new T.HemisphereLight(0xe0eeff,0xba8856,1.32))
 const map=document.getElementById('map')
 if(mobile){map.width=260;map.height=205}
 const group=new T.Group();scene.add(group)
 const pos=new T.Vector3()
 let last=-1,closeView=false,outline
 function toggle(){
  closeView=!closeView
  map.classList.toggle('terrain',closeView)
  document.getElementById('navButton').setAttribute('aria-pressed',String(closeView))
  last=-1
  return closeView
 }
 const materials=new Map()
 function load(world,id){
  const palette=[
   {bank:0xb67842},{bank:0xa97b58},{bank:0x6a7544},
   {bank:0xb6d3ea,road:0xeaf5ff,cliff:0x6a7891,boulder:0x667888},
   {bank:0x537751},{bank:0x263856,road:0x737d90}
  ][id]
  for(const m of group.children)if(m.isInstancedMesh)m.dispose()
  group.clear();last=-1;outline=null
  for(const m of world.group.children){
   const type=m.userData.kind
   if(mobile&&['cliff','cactus','pine','blossom'].includes(type))continue
   if(!type||!['road','bank','pine','boulder','cliff','cactus','water','ridge','blossom','building'].includes(type))continue
   const color=palette[type]??{building:0xc18150,blossom:0xf399ba,road:0xcfa978,bank:0x73543b,pine:0x164d42,boulder:0x91674a,cliff:0x926041,cactus:0x4a7646,water:0x287384,ridge:0x855537}[type]
   if(!materials.has(type))materials.set(type,new T.MeshLambertMaterial({color,side:T.DoubleSide,flatShading:true}))
   materials.get(type).color.set(color)
   let object
   if(m.isInstancedMesh){
    object=new T.InstancedMesh(m.geometry,materials.get(type),0)
    object.count=m.count;object.instanceMatrix=m.instanceMatrix;object.boundingSphere=m.boundingSphere.clone()
   }else object=new T.Mesh(m.geometry,materials.get(type))
   object.position.copy(m.position);object.quaternion.copy(m.quaternion);group.add(object)
  }
 }
 function draw(t,s,bots,menu,clock){
  if(menu||clock-last<(mobile?.099:.049))return
  last=clock
  const c=map,g=c.getContext('2d'),w=c.width,h=c.height
  if(!closeView){
   outline??=circuit(t,w,h)
   return outline(g,s,bots)
  }
  let p=t.at(s.d,s.r),a=p.a+s.yaw-s.slip
   camera.position.set(p.x-44*Math.sin(a),p.y+64,p.z+44*Math.cos(a))
   camera.lookAt(p.x+32*Math.sin(a),p.y,p.z-32*Math.cos(a))
   camera.far=330;scene.fog=new T.Fog(0x282729,100,243)
  camera.aspect=w/h;camera.updateProjectionMatrix()
  let ratio=renderer.getPixelRatio(),can=renderer.domElement,k=Math.min(1,can.width/w,can.height/h)
  const rw=Math.floor(w*k),rh=Math.floor(h*k)
  renderer.setViewport(0,0,rw/ratio,rh/ratio);renderer.setScissor(0,0,rw/ratio,rh/ratio);renderer.setScissorTest(true)
  const clear=renderer.getClearColor(new T.Color())
  renderer.setClearColor(0x242524);renderer.render(scene,camera)
  g.clearRect(0,0,w,h);g.drawImage(can,0,can.height-rh,rw,rh,0,0,w,h)
  renderer.setScissorTest(false);renderer.setViewport(0,0,can.width/ratio,can.height/ratio);renderer.setClearColor(clear)
  g.fillStyle='#10151e50';g.fillRect(0,0,w,h)
  function project(q){
    pos.set(q.x,q.y+.5,q.z).project(camera)
    return [(1+pos.x)*w/2,(1-pos.y)*h/2,pos.z]
  }
  g.lineCap='round';g.lineJoin='round'
  function stroke(start,end,color,width){
   g.beginPath()
   for(let d=start;d<=end;d+=2){
    let [x,y,z]=project(t.at(d))
    if(Math.abs(z)<1)g.lineTo(x,y)
   }
   g.lineWidth=width;g.strokeStyle=color;g.stroke()
  }
  const from=s.d-44,to=s.d+235
  stroke(from,to,'#151517',16);stroke(from,to,'#fff9dc',11)
  stroke(s.d,Math.min(to,t.total??t.L),'#ff9e15',7)
  function dot(q,color,r){
   let [x,y,z]=project(q);if(Math.abs(z)>=1)return
   g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();g.lineWidth=2;g.strokeStyle='#fff';g.stroke()
  }
  dot(t.at(0),'#ff9220',7)
  for(let b of bots)if(!b.done&&Math.abs(b.d-s.d-Math.round((b.d-s.d)/t.L)*t.L)<220)dot(t.at(b.d,b.r),'#f63848',7)
  let [x,y]=project(p)
  g.save();g.translate(x,y);g.rotate(s.slip)
  g.beginPath();g.moveTo(0,-19);g.lineTo(14,14);g.lineTo(0,8);g.lineTo(-14,14);g.closePath()
  g.strokeStyle='#13131b';g.lineWidth=6;g.stroke();g.fillStyle='#ffcb35';g.fill();g.restore()
 }
 return {load,draw,toggle}
}

export function names(g,camera,t,s,bots){
 if(s.time<.88||!bots.length)return
 const w=g.canvas.width,h=g.canvas.height,small=w<900||h<510
 const scale=small?.73:1,tagWidth=clamp(w*.071,84,123),placed=[]
 const order=raceOrder(s,bots)
 const relative=b=>b.d-s.d-Math.round((b.d-s.d)/t.L)*t.L
 for(const b of [...bots].sort((a,b)=>Math.abs(relative(a))-Math.abs(relative(b)))){
  const gap=relative(b)
  if(Math.abs(gap)>81||b.done||placed.length>=(small?2:4))continue
  const p=t.at(b.d,b.r),q=new T.Vector3(p.x,p.y+(b.id===6?2.46:1.89),p.z).project(camera)
  if(Math.abs(q.x)>.97||Math.abs(q.z)>1)continue
  let x=clamp((q.x+1)*w*.5,tagWidth/2,w-tagWidth/2),y=(1-q.y)*h*.5
  const overlap=()=>placed.some(p=>Math.abs(x-p.x)<tagWidth*scale+5&&Math.abs(y-p.y)<30*scale)
  if(overlap())y-=30*scale
  if(overlap()||y<h*(h>w?.25:.219)||y>h*.63)continue
  placed.push({x,y})
  g.save();g.translate(x,y);g.scale(scale,scale)
  g.globalAlpha=clamp((83-Math.abs(gap))/45)*clamp((s.time-.88)*3.3)*.94
  g.fillStyle='#101318d9';g.fillRect(-tagWidth/2,-23,tagWidth,23)
  g.fillStyle='#ff7d35';g.fillRect(-tagWidth/2,-23,22,23)
  g.beginPath();g.moveTo(-4,0);g.lineTo(4,0);g.lineTo(0,5);g.fill()
  g.font='16px race,sans-serif';g.textAlign='center';g.fillStyle='#161616'
  g.fillText(order.indexOf(b)+1,-tagWidth/2+11,-6)
  g.fillStyle='white';g.fillText(b.name.toUpperCase(),11,-6,tagWidth-27);g.restore()
 }
}

// Project the full route once. Per-frame work is limited to progress and
// vehicle markers. Both views use the same spline, including the lap seam.
function circuit(t,w,h){
 const xs=t.list.map(o=>o.x),zs=t.list.map(o=>o.z)
 const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs)
 const k=.811*Math.min(w/(maxX-minX),h/(maxZ-minZ))
 const project=p=>[w/2+k*(p.x-(minX+maxX)/2),h/2+k*(p.z-(minZ+maxZ)/2)]
 const path=new Path2D()
 const points=t.list.filter((p,i)=>i%4===0).map(project)
 for(const [x,y] of points)path.lineTo(x,y)
 path.closePath()
 const size=w/416
 return (g,s,bots)=>{
  g.clearRect(0,0,w,h)
  g.save()
  g.lineCap='round';g.lineJoin='round'
  g.strokeStyle='#091019c9';g.lineWidth=22*size;g.stroke(path)
  g.strokeStyle='#fff6e4';g.lineWidth=10*size;g.stroke(path)
  const progress=(s.d%t.L)/t.L
  g.beginPath()
  for(let i=0;i<progress*points.length;i++)g.lineTo(...points[i])
  g.lineTo(...project(t.at(s.d)))
  g.strokeStyle='#ff783a';g.stroke()
  for(let i=1;i<SECTORS;i++){
   const [x,y]=project(t.at(t.L*i/SECTORS))
   g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillStyle='#ffd491';g.strokeStyle='#111820';g.lineWidth=2.5*size;g.fillRect(-5*size,-5*size,10*size,10*size);g.strokeRect(-5*size,-5*size,10*size,10*size);g.restore()
  }
  const [sx,sy]=points[0]
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
   g.fillStyle=(i+j)%2?'#fdf2df':'#181d24'
   g.fillRect(sx+(i-1)*8*size,sy+(j-1)*8*size,8*size,8*size)
  }
  for(const b of bots){
   if(b.done)continue
   const [x,y]=project(t.at(b.d,b.r))
   g.beginPath();g.arc(x,y,size*9,0,2*Math.PI);g.fillStyle='#55d9ed';g.fill()
   g.strokeStyle='#0c1a20';g.lineWidth=3*size;g.stroke()
  }
  const p=t.at(s.d,s.r),[x,y]=project(p)
  g.translate(x,y);g.rotate(p.a+s.yaw);g.scale(size,size)
  g.beginPath();g.moveTo(0,-23);g.lineTo(15,16);g.lineTo(0,10);g.lineTo(-15,16);g.closePath()
  g.lineWidth=10;g.strokeStyle='#111b22';g.stroke()
  g.lineWidth=4;g.strokeStyle='#fff7e3';g.stroke()
  g.fillStyle='#ff692f';g.fill();g.restore()
 }
}
