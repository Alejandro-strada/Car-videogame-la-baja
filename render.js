import {navigation,names} from './navigation.js'
import {raceView} from './rivals.js'
import * as T from 'three'
import {environment} from './world.js'
import {skyDome} from './materials.js'
import {vehicle,tex} from './car.js'
import {TAU,mix,wrap,clamp} from './sim.mjs'
export function createView(canvas,rain){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.06,1800)
 const cube=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const probe=new T.CubeCamera(.23,1900,cube)
 let reflectionKey=''
 const rivals=raceView(scene),nav=navigation(renderer)
 const sun=new T.DirectionalLight(0xffdfad,2.4),ambient=new T.HemisphereLight(0xfff4ea,0xec9b66,1.64)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.8,far:145});sun.shadow.normalBias=.012;sun.shadow.bias=-.00026
 const {sky,uniforms,env,rot}=skyDome()
 scene.add(sky,sun,sun.target,ambient)
 scene.fog=new T.FogExp2(0xffdfbd,.00185)
 scene.environment=env;scene.environmentRotation.y=rot
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05
 const dustTex=tex(128,128,g=>{
   let b=g.createRadialGradient(64,64,3,64,64,63);b.addColorStop(0,'#fff');b.addColorStop(.35,'#ffffffac');b.addColorStop(1,'#ffffff00');g.fillStyle=b;g.fillRect(0,0,128,128)
 })
 let particles=Array.from({length:56},()=>{
  let o=new T.Sprite(new T.SpriteMaterial({map:dustTex,transparent:true,depthWrite:false}));o.visible=false;o.life=0;scene.add(o);return o
 })
 // Keep a bounded ring of tire impressions, shared by all three cameras.
 const marks=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(480*18),3)
 positions.setUsage(T.DynamicDrawUsage);marks.setAttribute('position',positions)
 const trails=new T.Mesh(marks,new T.MeshBasicMaterial({color:0x361801,transparent:true,opacity:.43,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4}))
 trails.frustumCulled=false;scene.add(trails)
 let mark=0,last=null
 function tracks(s,p,a){
   if(Math.abs(s.v)<5||(!s.off&&s.slide<.12&&Math.abs(s.slip)<.2)){last=null;return}
   let here=new T.Vector3(p.x,p.y+.031,p.z)
   if(last&&here.distanceTo(last.here)<.35)return
   let line=[]
   for(let width of [-1.02,-.79,.79,1.02]){
    let x=width*Math.cos(a)-car.ax*Math.sin(a),z=width*Math.sin(a)+car.ax*Math.cos(a)
    let y=Math.tan(p.pitch)*(x*Math.sin(p.a)-z*Math.cos(p.a))
    line.push(here.clone().add(new T.Vector3(x,y,z)))
   }
   if(last&&here.distanceTo(last.here)<6){
    for(let k of [0,2]){
     let offset=mark*6
     for(let v of [last.line[k],last.line[k+1],line[k],line[k],last.line[k+1],line[k+1]])positions.setXYZ(offset++,v.x,v.y,v.z)
     mark=(mark+1)%480
    }
    positions.needsUpdate=true
   }
   last={here,line}
 }
 let t,world,car,models=[],current=-1,follow,bank=0,clock=0,particle=0,emit=0
 function select(track,id){
   if(!t||t.id!==track.id){
    if(world){
     scene.remove(world.group)
     let objects=new Set()
     world.group.traverse(o=>{if(o.isMesh){objects.add(o.geometry);objects.add(o.material);if(o.material.map&&!o.material.map.userData.shared)objects.add(o.material.map);if(o.isInstancedMesh)o.dispose()}})
     objects.forEach(o=>o.dispose())
    }
    t=track;world=environment(t);scene.add(world.group);nav.load(world)
   }
   if(current!==id){
    if(car)scene.remove(car.group)
    current=id;car=models[id]??(models[id]=vehicle(id));scene.add(car.group)
   }
   clear()
 }
 function clear(){last=null;mark=0;positions.array.fill(0);positions.needsUpdate=true;particles.forEach(o=>{o.life=0;o.visible=false});follow=undefined;bank=0}
 function resize(){
  let w=innerWidth,h=innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(2560000/(w*h))))
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  rain.width=w;rain.height=h
 }
 resize();window.addEventListener('resize',resize)
 const g=rain.getContext('2d'),blue=new T.Color(0xc0cfda),gold=new T.Color(0xeab379),day=new T.Color(0xe6bd9b)
 function frame(s,{wet,dust},view,show,brake,dt,bots=[],finale=-1){
  const podium=finale>=0
  rivals.draw(t,bots,s,dt)
  clock+=dt
  const speed=Math.abs(s.v),p=t.at(show?(podium?12:74):s.d,show?0:s.r),a=p.a+(show?0:s.yaw),v=show?0:speed
  const side=new T.Vector3(Math.cos(a),0,Math.sin(a)),forward=new T.Vector3(Math.sin(a),0,-Math.cos(a))
  car.group.position.set(p.x,p.y+.016,p.z)
  car.group.rotation.set(p.pitch*Math.cos(s.yaw),-a,-p.pitch*Math.sin(s.yaw),'YXZ')
  car.body.rotation.z=show?0:mix(car.body.rotation.z,s.rot*.027,1-Math.exp(-dt*7))
  car.body.rotation.x=show?0:mix(car.body.rotation.x,brake&&v>2?-.013:0,1-Math.exp(-dt*6))
  car.body.position.y=0
  car.tail.emissiveIntensity=brake?6.6:1.32+wet*.73
  car.paint.clearcoatRoughness=.086-.037*wet
  car.glass.opacity=.725+.07*wet
  for(const light of car.lights){
   light.material.opacity=light.userData.front?.83:brake?.82:.32+wet*.15
  }
  for(let {hub,tire,front} of car.wheels){
    if(front)hub.rotation.y=show?-.25:-s.steer*.36
    tire.rotation.x-=s.v*dt/.39
  }
  let focus=car.group.position.clone()
  if(show){
   let spin=-.88+.21*Math.sin(clock*.47),dist=camera.aspect<1?9:7.88*Math.max(1,1.69/camera.aspect)
   if(podium){
    const ease=1-Math.exp(-finale*.82)
    spin=-1.64+.94*ease+.24*Math.sin(finale*.47)
    dist=(8.48-1.05*ease)*(camera.aspect<1?1.38:Math.max(1,1.74/camera.aspect))
   }
   camera.position.copy(focus).addScaledVector(side,Math.sin(spin)*dist).addScaledVector(forward,Math.cos(spin)*dist)
   camera.position.y+=(podium?.84+.3*Math.cos(finale*.52):1.095)+Math.cos(spin)*dist*p.pitch
   focus.y+=.77;camera.fov=camera.aspect<1?48:34
   camera.lookAt(focus);camera.setViewOffset(innerWidth,innerHeight,camera.aspect<1?0:-innerWidth*.187,camera.aspect<1?innerHeight*.255:0,innerWidth,innerHeight)
  }else{
   if(camera.view?.enabled)camera.clearViewOffset()
   const target=a-.76*s.slip
   if(follow===undefined)follow=target
   follow+=wrap(target-follow)*(1-Math.exp(-dt*8.7))
   let near=view===1,far=view===2,dist=near?-.93:far?9.3:6.75,ht=near?1.345:far?4.4:2.62
   let dir=near?a-s.slip*.18:follow
   camera.position.copy(focus).add(new T.Vector3(-Math.sin(dir)*dist,ht-dist*p.pitch*Math.cos(dir-p.a),Math.cos(dir)*dist))
   
   let aim=near?18:11
   focus.add(new T.Vector3(Math.sin(dir)*aim,(near?.32:far?-.33:.29)+aim*p.pitch*Math.cos(dir-p.a),-Math.cos(dir)*aim))
   camera.fov=(near?68:far?59:54)+clamp(speed/50)*9
   camera.lookAt(focus)
   bank=mix(bank,-.019*s.rot,1-Math.exp(-dt*5))
   camera.rotateZ(bank)
  }
  camera.updateProjectionMatrix()
  sky.position.copy(camera.position)
  sun.target.position.copy(car.group.position);sun.position.copy(sun.target.position).addScaledVector(uniforms.sun.value,70)
  sun.color.set(podium?0xffbd76:0xffdfa9)
  sun.intensity=(podium?5.2:4.11)-wet*3.35-dust*2.38;ambient.intensity=.62+wet*.41
  scene.environmentIntensity=1.45-.82*wet-.63*dust
  world.wet.value=wet
  world.lamps.value.set(p.x,p.z,-Math.sin(a),Math.cos(a));world.glow.value=brake?1.47:.52
  for(const m of world.group.children)if(m.userData.range)m.visible=camera.position.distanceTo(m.boundingSphere.center)<m.boundingSphere.radius+m.userData.range
  ambient.color.set(0xfff4ec).lerp(blue,wet)
  uniforms.wet.value=wet;uniforms.dust.value=dust
  scene.fog.color.copy(day).lerp(blue,wet).lerp(gold,dust)
  scene.fog.density=.00165+wet*.0045+dust*.013
  world.road.color.copy(world.dry).lerp(world.mud,wet);world.road.roughness=.93-.73*wet
  if(!show)tracks(s,p,a)
  if(!show&&v>4){
   emit+=dt*(9+v*.64+Math.abs(s.slip)*26)
   while(emit>=1){
    let o=particles[particle++%particles.length];emit--
    let direction=particle%2?1:-1
    o.position.copy(car.group.position).addScaledVector(side,direction*.907).addScaledVector(forward,-1.92)
    o.position.y+=.33;o.life=1;o.visible=true;o.vel=side.clone().multiplyScalar(direction*(2.5+Math.random()*2.8)+s.slip*5.7)
    o.material.color.set(wet>.54?0xb7ab9c:0xe4b78c)
    o.strength=clamp(v/18)*(.54+Math.abs(s.slip)*.39+Number(s.off)*.34)*(1-.49*wet)
   }
  }
  for(let o of particles)if(o.life>0){
   o.life=Math.max(0,o.life-dt*1.27);o.visible=!!o.life;o.material.opacity=o.strength*o.life**1.5
   o.position.addScaledVector(o.vel,dt);o.position.y+=dt*1.01;o.scale.setScalar(.56+5.4*(1-o.life))
  }
  const key=t.id+':'+podium
  if(show&&reflectionKey!==key){
   car.group.visible=false
   probe.position.copy(car.group.position);probe.position.y+=1.07
   probe.update(renderer,scene);car.group.visible=true;reflectionKey=key
  }
  for(const m of [car.glass]){
   const local=show?cube.texture:null
   if(m.envMap!==local){m.envMap=local;m.envMapIntensity=1.22;m.needsUpdate=true}
  }
  if(!podium)nav.draw(t,s,bots,show,clock)
  renderer.render(scene,camera)
  g.clearRect(0,0,rain.width,rain.height)
  if(!show)names(g,camera,t,s,bots)
  if(wet>.02&&!show){
   const w=rain.width,h=rain.height
   g.strokeStyle='rgba(222,238,255,'+(.47*wet)+')';g.lineWidth=1.4;g.beginPath()
   for(let j=0;j<w*h*.00055*wet;j++){
    let x=Math.random()*w,y=Math.random()*h
    g.moveTo(x,y);g.lineTo(x-3+v*(x/w-.5)*.66,y+6+Math.random()*16)
   }g.stroke()
  }
 }
 return {select,frame,clear,newRace(){clear();rivals.clear(world)},hit(s){rivals.hit(world,s)}}
}
