import * as T from 'three'
import {clamp} from './sim.mjs'

// The navigation camera shares terrain and instances with the driving scene.
// No second WebGL context or full-resolution readback is needed.
export function navigation(renderer,mobile=false){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,2,500)
 const sun=new T.DirectionalLight(0xffedcf,2.45)
 sun.position.set(4,5,2);scene.add(sun,new T.HemisphereLight(0xe0eeff,0xba8856,1.32))
 const map=document.getElementById('map'),outline=document.getElementById('outline')
 if(mobile){map.width=260;map.height=205}
 const group=new T.Group();scene.add(group)
 const pos=new T.Vector3(),base=new T.Vector3()
 let last=-1,menuDrawn=false
 const materials=new Map()
 function load(world,id){
  const palette=[
   {bank:0xb67842},{bank:0xa97b58},{bank:0x6a7544},
   {bank:0xb6d3ea,road:0xeaf5ff,cliff:0x6a7891,boulder:0x667888},
   {bank:0x537751},{bank:0x263856,road:0x737d90}
  ][id]
  for(const m of group.children)if(m.isInstancedMesh)m.dispose()
  group.clear();last=-1;menuDrawn=false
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
  if(menu?menuDrawn:clock-last<(mobile?.099:.049))return
  last=clock;menuDrawn=menu
  const c=menu?outline:map,g=c.getContext('2d'),w=c.width,h=c.height
  let p=t.at(s.d,s.r),a=p.a+s.yaw-s.slip
  if(menu){
   const bounds=new T.Box3().setFromPoints(t.list.map(v=>new T.Vector3(v.x,v.y,v.z)))
   bounds.getCenter(base);const size=bounds.getSize(pos),d=Math.max(size.z,size.x*.82)*1.24
   camera.position.copy(base).add(new T.Vector3(0,d,d*.82));camera.far=3200
   camera.lookAt(base);scene.fog=null
  }else{
   camera.position.set(p.x-44*Math.sin(a),p.y+64,p.z+44*Math.cos(a))
   camera.lookAt(p.x+32*Math.sin(a),p.y,p.z-32*Math.cos(a))
   camera.far=330;scene.fog=new T.Fog(0x282729,100,243)
  }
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
   for(let d=start;d<=end;d+=menu?5:2){
    let [x,y,z]=project(t.at(d))
    if(Math.abs(z)<1)g.lineTo(x,y)
   }
   g.lineWidth=width;g.strokeStyle=color;g.stroke()
  }
  const from=menu?0:s.d-44,to=menu?t.L+6:s.d+235
  stroke(from,to,'#151517',menu?11:16);stroke(from,to,'#fff9dc',menu?6:11)
  if(!menu)stroke(s.d,Math.min(to,t.total??t.L),'#ff9e15',7)
  function dot(q,color,r){
   let [x,y,z]=project(q);if(Math.abs(z)>=1)return
   g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();g.lineWidth=2;g.strokeStyle='#fff';g.stroke()
  }
  dot(t.at(0),'#ff9220',menu?8:7)
  if(menu)return
  for(let b of bots)if(Math.abs(b.d-s.d)<220)dot(t.at(b.d,b.r),'#f63848',7)
  let [x,y]=project(p)
  g.save();g.translate(x,y);g.rotate(s.slip)
  g.beginPath();g.moveTo(0,-19);g.lineTo(14,14);g.lineTo(0,8);g.lineTo(-14,14);g.closePath()
  g.strokeStyle='#13131b';g.lineWidth=6;g.stroke();g.fillStyle='#ffcb35';g.fill();g.restore()
 }
 return {load,draw}
}

export function names(g,camera,t,s,bots){
 const w=g.canvas.width,h=g.canvas.height,tagWidth=clamp(w*.085,85,133),placed=[]
 for(const b of bots){
  if(b.d<s.d-100||b.d>s.d+100||b.done)continue
  const p=t.at(b.d,b.r),q=new T.Vector3(p.x,p.y+1.89,p.z).project(camera)
  if(Math.abs(q.x)>.97||Math.abs(q.z)>1)continue
  let x=clamp((q.x+1)*w*.5,tagWidth/2,w-tagWidth/2),y=(1-q.y)*h*.5
  for(let i=0;i<3;i++)if(placed.some(p=>Math.abs(x-p.x)<tagWidth+4&&Math.abs(y-p.y)<25))y-=27
  if(y<h*.18)continue
  placed.push({x,y})
  g.save();g.translate(x,y);g.globalAlpha=clamp((105-Math.abs(b.d-s.d))/39)
  g.fillStyle='#101318d9';g.fillRect(-tagWidth/2,-23,tagWidth,23)
  g.fillStyle='#ffb01f';g.fillRect(-tagWidth/2,-23,22,23)
  g.beginPath();g.moveTo(-4,0);g.lineTo(4,0);g.lineTo(0,5);g.fill()
  g.font='16px race,sans-serif';g.textAlign='center';g.fillStyle='#161616'
  g.fillText(1+Number(s.d>b.d)+bots.filter(o=>o.d>b.d||o.d===b.d&&o.i<b.i).length,-tagWidth/2+11,-6)
  g.fillStyle='white';g.fillText(b.name.toUpperCase(),11,-6,tagWidth-27);g.restore()
 }
}
