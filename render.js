import {ghostView} from './ghostView.js'
import {crashFX,feedback} from './crash.js'
import {showroom,lensPass} from './showroom.js'
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js'
import {FXAAShader} from 'three/examples/jsm/shaders/FXAAShader.js'
import {adaptive} from './adaptive.mjs'
import {reflections} from './reflections.js'
import {navigation,names} from './navigation.js'
import {raceView} from './rivals.js'
import * as T from 'three'
import {environment} from './world.js'
import {skyDome} from './materials.js'
import {tireSpray} from './spray.js'
import {vehicle} from './car.js'
import {rng,TAU,mix,wrap,clamp} from './sim.mjs'
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js'
export function createView(canvas,rain,mode=2,mobile=false){
 const tuner=adaptive()
 let quality,automatic
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.06,2300)
 const reflect=reflections(renderer,scene,mobile)
 const rivals=raceView(scene,mobile),nav=navigation(renderer,mobile),ghostCar=ghostView(scene)
 const sun=new T.DirectionalLight(0xffdfad,2.4),ambient=new T.HemisphereLight(0xfff4ea,0xec9b66,1.64)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.8,far:145});sun.shadow.normalBias=.012;sun.shadow.bias=-.00026
 const {sky,uniforms,env,rot}=skyDome()
 const nightColor=new T.Color(0x192842),beams=new T.SpotLight(0xffe6af,0,78,.48,.63,1.37)
 scene.add(beams,beams.target)
 scene.add(sky,sun,sun.target,ambient)
 scene.fog=new T.FogExp2(0xffdfbd,.00185)
 scene.environment=env;scene.environmentRotation.y=rot
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const composerTarget=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType})
 const composer=new EffectComposer(renderer,composerTarget)
 // Each render target needs independent depth storage.
 for(const target of [composer.renderTarget1,composer.renderTarget2])target.depthTexture=new T.DepthTexture(1,1)
 const bloom=new UnrealBloomPass(new T.Vector2(1,1),.24,.42,1.05)
 const lens=lensPass(),frameCar=showroom(camera),aa=new ShaderPass(FXAAShader)
 composer.addPass(new RenderPass(scene,camera))
 composer.addPass(lens)
 composer.addPass(bloom)
 composer.addPass(new OutputPass())
 composer.addPass(aa)
 const spray=tireSpray(scene),crashes=crashFX(scene,spray,mobile)
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let smokeAt=0
 // Keep a bounded ring of tire impressions, shared by all cameras.
 const marks=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(24000*18),3)
 positions.setUsage(T.DynamicDrawUsage);marks.setAttribute('position',positions)
 const trails=new T.Mesh(marks,new T.MeshBasicMaterial({color:0x361801,transparent:true,opacity:.43,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4}))
 trails.frustumCulled=false;scene.add(trails)
 let mark=0,last=null,used=0
 function tracks(s,p,a){
   if(Math.abs(s.v)<5||(t.id!==3&&!s.off&&s.slide<.12&&Math.abs(s.slip)<.2)){last=null;return}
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
     mark=(mark+1)%24000
    }
    used=Math.min(24000,used+2);marks.setDrawRange(0,used*6)
    positions.addUpdateRange(((mark+23998)%24000)*18,36);positions.needsUpdate=true
   }
   last={here,line}
 }
 let t,world,car,models=[],current=-1,follow,bank=0,clock=0,surge=0
 function select(track,id){
   if(!t||t.id!==track.id){
    if(world){
     scene.remove(world.group)
     let objects=new Set()
     world.group.traverse(o=>{if(o.isMesh){objects.add(o.geometry);objects.add(o.material);if(o.material.map&&!o.material.map.userData.shared)objects.add(o.material.map);if(o.isInstancedMesh)o.dispose()}})
     objects.forEach(o=>o.dispose())
    }
    t=track;spray.surface(t.id);trails.material.color.set(t.id===3?0x758caa:0x361801);world=environment(t,mobile);scene.add(world.group);nav.load(world,t.id)
   }
   if(current!==id){
    if(car)scene.remove(car.group)
    current=id;car=models[id]??(models[id]=vehicle(id,mobile));scene.add(car.group)
   }
   clear()
 }
 function clear(){tuner.reset();last=null;mark=used=0;marks.setDrawRange(0,0);positions.array.fill(0);positions.needsUpdate=true;spray.clear();crashes.clear();smokeAt=0;surge=0;follow=undefined;bank=0}
 function resize(){
  let w=innerWidth,h=innerHeight
  const ratio=automatic?tuner.current.ratio:[.85,1.1,1.65,2][quality]
  const budget=automatic?tuner.current.budget:[750000,1450000,2560000,4200000][quality]
  const dpr=Math.min(devicePixelRatio,ratio,Math.sqrt(budget/(w*h)))
  renderer.setDrawingBufferSize(w,h,dpr)
  composer.setPixelRatio(dpr);composer.setSize(w,h);bloom.resolution.set(w,h)
  aa.uniforms.resolution.value.set(1/canvas.width,1/canvas.height)
  camera.aspect=w/h;camera.updateProjectionMatrix()
  if(rain.width!==w||rain.height!==h){rain.width=w;rain.height=h}
 }
 function setQuality(value){
  automatic=value===4
  tuner.reset()
  quality=automatic?tuner.current.detail:value
  const pixels=automatic?1024:[512,1024,2048,3072][value]
  if(sun.shadow.mapSize.x!==pixels){
   sun.shadow.map?.dispose();sun.shadow.map=null
   sun.shadow.mapSize.set(pixels,pixels)
  }
  resize()
 }
 setQuality(mode);window.addEventListener('resize',resize)
 const g=rain.getContext('2d'),blue=new T.Color(0xc0cfda),gold=new T.Color(0xeab379)
 // Stable streaks move continuously between frames, even on slower displays.
 const random=rng(1972)
 const drops=Array.from({length:1400},()=>({x:random(),y:random(),depth:.32+.68*random()}))
 const beads=Array.from({length:90},()=>({x:random(),y:random(),r:1.5+random()*3.2,life:random()}))
 const mist=[0xffdfbd,0xb2dde8,0xa2bbb8,0xc1daef,0xc6cfef,0x404868].map(c=>new T.Color(c))
 const evening=new T.Color(0xffae63),sunsetFog=new T.Color(0xe18f59)
 function frame(s,{wet,dust},view,show,brake,dt,bots=[],finale=-1,preview={}){
  const podium=finale>=0
  if(automatic&&!show&&tuner.sample(dt)){
   quality=tuner.current.detail
   resize()
  }
  ghostCar(t,car,s,show?null:preview.ghost)
  rivals.draw(t,bots,s,dt,spray,wet,view)
  clock+=dt
  const speed=Math.abs(s.v),p=t.at(show?(podium?12:[61,265,112,105,80,78][t.id]):s.d,show?0:s.r),a=p.a+(show?0:s.yaw),v=show?0:speed
  const side=new T.Vector3(Math.cos(a),0,Math.sin(a)),forward=new T.Vector3(Math.sin(a),0,-Math.cos(a))
  car.group.position.set(p.x,p.y+.016+s.air,p.z)
  const incline=s.air>0?s.airPitch:p.pitch
  car.group.rotation.set(incline*Math.cos(s.yaw),-a,-incline*Math.sin(s.yaw),'YXZ')
  car.body.rotation.z=show?0:s.roll
  car.body.rotation.x=show?0:s.pitch
  car.body.position.y=show?0:s.heave
  car.shadow.visible=s.air<.12
  car.shadow.position.y=.038-s.air
  car.shadow.material.opacity=1-clamp(s.air*.68)
  car.grime.opacity=show?(podium?.87:.36):.12+.87*s.dirt
  car.grime.color.set(t.id===3?0xe0edff:wet>.4?0x8c6547:0xffffff)
  car.deform(s)
  car.flame(s,clock,show)
  car.pilot.visible=show||view!==3
  car.cabin.group.visible=!car.pilot.visible
  car.paint.roughness=.23+s.damage*.36
  car.tail.emissiveIntensity=brake?6.6:1.32+wet*.73
  car.paint.clearcoatRoughness=.086-.037*wet
  car.glass.opacity=!show&&view===3 ? .085:.725+.07*wet
  for(const light of car.lights){
   light.material.opacity=light.userData.front?.83:brake?.82:.32+wet*.15
  }
  for(let {hub,tire,front,blur} of car.wheels){
    const offset=-hub.position.z*Math.cos(s.yaw)+hub.position.x*Math.sin(s.yaw)
    const bump=show||s.air?0:clamp(t.at(s.d+offset).y-p.y-offset*Math.tan(p.pitch),-.044,.044)
    hub.position.y=car.radius+bump-(car.truck?.094:.035)*clamp(s.air*5)
    if(front)hub.rotation.y=show?-.25:-s.steer*.36
    tire.rotation.x-=(s.v+(!front||car.truck?s.spin*20:0))*dt/car.radius
    if(blur)blur.material.opacity=show?0:clamp((speed-16)/22)*.78
  }
  let focus=car.group.position.clone()
  if(show){
   const portrait=camera.aspect<=1
   let spin=(t.id===1?.803:-.776)+(preview.spin||0)+(preview.still?0:.125*Math.sin(clock*.325))
   let dist=portrait?Math.max(5.35,6.6/camera.aspect):Math.max(6.18,13.28/camera.aspect)
   if(!portrait&&innerHeight<540)dist*=1.16
   if(podium){
    const ease=1-Math.exp(-finale*.82)
    const family=bots.length>0
    spin=family?-.31+.28*ease+.089*Math.sin(finale*.47):-1.15+.54*ease+.16*Math.sin(finale*.47)
    // Never drive the podium camera through the roadside stands or arch
    // to compensate for a narrow phone frame: widen the lens instead.
    dist=(family?12.9+.78*ease:8.56+1.19*ease)*(portrait?1:Math.max(1,1.7/camera.aspect))
   }
   camera.position.copy(focus).addScaledVector(side,Math.sin(spin)*dist).addScaledVector(forward,Math.cos(spin)*dist)
   camera.position.y+=(car.truck?.435:0)+(podium?1.21+.28*Math.cos(finale*.52):1.095)+Math.cos(spin)*dist*p.pitch
   focus.y+=car.truck?1.024:.73;camera.fov=portrait?(podium?Math.min(79,48+18*(1/camera.aspect-1)+(bots.length?4:0)):48):34
   camera.lookAt(focus)
   if(podium)camera.setViewOffset(innerWidth,innerHeight,portrait?0:-innerWidth*.187,portrait?innerHeight*(innerHeight<700?.30:.26):0,innerWidth,innerHeight)
   else frameCar(car,preview.rect)
   lens.uniforms.focus.value=dist
  }else{
   if(camera.view?.enabled)camera.clearViewOffset()
   const target=a-.76*s.slip
   if(follow===undefined)follow=target
   follow+=wrap(target-follow)*(1-Math.exp(-dt*8.7))
   let near=view===1,far=view===2,dist=near?-.93:far?9.3:6.75,ht=near?1.345:far?4.4:2.62
   // Keep road and shoulders visible above the phone controls.
   const portrait=clamp((1-camera.aspect)*2)
   if(car.truck){ht+=near?.379:.476;if(!near)dist+=.856}
   if(!near){dist+=portrait*2.65;ht+=portrait*1.35}
   let dir=near?a-s.slip*.18:follow
   const grade=(t.at(s.d+8).y-t.at(s.d-6).y)/14
   camera.position.copy(focus).add(new T.Vector3(-Math.sin(dir)*dist,ht-dist*grade*Math.cos(dir-p.a),Math.cos(dir)*dist))
   
   let aim=near?18:11
   focus.add(new T.Vector3(Math.sin(dir)*aim,(near?.32:far?-.33:.29)+aim*grade*Math.cos(dir-p.a),-Math.cos(dir)*aim))
   camera.fov=(near?68:far?59:54)+clamp(speed/50)*9
   camera.lookAt(focus)
   surge=mix(surge,+s.boosting,1-Math.exp(-dt*6.5))
   if(!reduce.matches)camera.fov+=4.5*surge
   if(portrait&&!near)camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*(.14+.077*clamp((770-innerHeight)/200))*portrait,innerWidth,innerHeight)
   bank=mix(bank,-.019*s.rot,1-Math.exp(-dt*5))
   camera.rotateZ(bank)
   if(view===3){
    car.cabin.update(s)
    car.body.localToWorld(camera.position.copy(car.cabin.eye))
    car.body.getWorldQuaternion(camera.quaternion)
    camera.rotateX(-.035)
    camera.fov=84
   }
   if(view===4){
    camera.position.copy(car.group.position).addScaledVector(forward,-2.5);camera.position.y+=car.truck?2.01:1.49
    camera.lookAt(focus.copy(car.group.position).addScaledVector(forward,-25))
   }
  }
  g.clearRect(0,0,rain.width,rain.height)
  if(!show)feedback(g,s,camera,view,clock,reduce.matches)
  camera.updateProjectionMatrix()
  sky.position.copy(camera.position)
  const night=t.id===5?1:show?0:clamp((s.time-90)/36)*clamp((202-s.time)/34)
  uniforms.night.value=night
  uniforms.haze.value.copy(mist[t.id])
  if(t.id>=3)dust*=.26
  if(t.id===2)dust*=.58
  const dusk=(podium?1:[.86,.07,.25,.02,.09,.05][t.id])*(1-wet)*(1-dust*.7)
  uniforms.dusk.value=dusk;uniforms.clock.value=clock
  uniforms.sun.value.set(.556-.39*dusk,.326-.18*dusk,-.831).normalize()
  if(show&&!podium&&t.id===0){
   uniforms.sun.value.copy(side).multiplyScalar(.545).addScaledVector(forward,-.84)
   uniforms.sun.value.y=.179
   uniforms.sun.value.normalize()
  }
  world.time.value=clock
  for(const item of world.moving)item.move(clock)
  sun.target.position.copy(car.group.position);sun.position.copy(sun.target.position).addScaledVector(uniforms.sun.value,70)
  sun.color.set(t.id===3?0xf2f8ff:0xffdfa9).lerp(evening,dusk)
  sun.intensity=(podium?5.2:4.11)-wet*3.35-dust*2.38;ambient.intensity=.62+wet*.41
  scene.environmentIntensity=1.45-.82*wet-.63*dust
  const lamp=world.rivalLights.value
  for(let i=0;i<lamp.length;i++){
   const b=bots[i]
   if(!b||b.done||Math.abs(s.d-b.d)>90){lamp[i].set(0,0,0,0);continue}
   const q=t.at(b.d,b.r)
   lamp[i].set(q.x,q.z,-Math.sin(q.a+b.yaw),Math.cos(q.a+b.yaw))
  }
  bloom.strength=t.id===3?.055:t.id===5?.32:.198
  bloom.threshold=t.id===3?2.25:1.1
  renderer.toneMappingExposure=t.id===3?.86:t.id===5?1.14:1.025
  world.wet.value=t.id===3?.04:wet
  world.lamps.value.set(p.x,p.z,-Math.sin(a),Math.cos(a));world.glow.value=brake?1.47:.52
  const range=[.53,.76,1,1.24][quality]
  for(const m of world.group.children)if(m.userData.range){
   const radius=m.boundingSphere.radius+m.userData.range*range
   m.visible=camera.position.distanceToSquared(m.boundingSphere.center)<radius*radius
  }
  ambient.color.set(0xfff4ec).lerp(blue,wet)
  uniforms.wet.value=wet;uniforms.dust.value=dust
  scene.fog.color.copy(mist[t.id]).lerp(sunsetFog,dusk*.66).lerp(blue,wet).lerp(gold,dust)
  scene.fog.density=(t.id===0?.00117:.00082)+wet*.0045+dust*.013
  world.horizonFog.value=scene.fog.density
  sun.intensity*=1-night*.865;ambient.intensity*=1-night*.53
  scene.environmentIntensity*=1-night*(show?.39:.65)
  scene.fog.color.lerp(nightColor,night)
  beams.intensity=show?night*58:(night*1430+wet*90)*(1-.49*s.dentFront)
  beams.position.copy(car.group.position).addScaledVector(forward,2.3);beams.position.y+=.83
  beams.target.position.copy(car.group.position).addScaledVector(forward,29);beams.target.position.y+=p.pitch*29-.8
  world.road.color.copy(world.dry).lerp(world.mud,t.id===3?0:wet);world.road.roughness=.93-.73*wet
  if(!show&&!s.air)tracks(s,p,a)
  else last=null
  if(!show){
   if(s.damage>.57&&clock>=smokeAt){
    smokeAt=clock+.088
    const hood=car.group.position.clone().addScaledVector(forward,1.46).addScaledVector(side,.46)
    hood.y+=1.02
    spray.puff(hood,1,false,true)
   }
   crashes.draw(dt)
   if(!s.air)spray.emit(0,car.group,s.v,wet,Math.abs(s.slip)+Number(s.off)*.4+s.spin*.5,dt)
   spray.update(camera,dt)
  }
  reflect(car,t.id,show,podium,quality,clock,!show&&view===3)
  if(!podium)nav.draw(t,s,bots,show,clock)
  if((!mobile&&quality>=2)||show&&(!mobile||quality>=1)){
   lens.enabled=show
   bloom.enabled=hdr&&!mobile
   if(show){
    const size=Math.min(innerWidth,innerHeight)*.009
    lens.uniforms.lens.value.set(camera.near,camera.far,size/innerWidth,size/innerHeight)
    lens.uniforms.golden.value=t.id===0||t.id===2?1:0
    lens.uniforms.depthMap.value=composer.readBuffer.depthTexture
   }
   composer.render()
  }else renderer.render(scene,camera)
  if(!show)names(g,camera,t,s,bots)
  if(!show&&view===3&&s.damage>.05){
   g.strokeStyle='rgba(255,250,235,.49)';g.lineWidth=1
   for(let j=0;j<Math.ceil(s.damage*11);j++){
    const x=rain.width*(.87+.08*Math.sin(j*17)),y=rain.height*.09
    g.beginPath();g.moveTo(x,y)
    for(let k=1;k<7;k++)g.lineTo(x+k*13*Math.cos(j*3.7)+Math.sin(k*5)*4,y+k*17*Math.sin(j*3.7))
    g.stroke()
   }
  }
  if(wet>.02&&!show){
   const w=rain.width,h=rain.height
   const count=Math.min(drops.length,Math.ceil(w*h*[.00021,.00035,.00058,.0007][quality]))
   if(t.id===3){
    for(let layer=0;layer<2;layer++){
     g.fillStyle=`rgba(236,246,255,${(layer?.68:.28)*wet})`
     g.beginPath()
     for(let j=layer;j<count;j+=2){
      const drop=drops[j],z=drop.depth
      const dx=(-90+Math.sin(clock*2.2+j)*42+v*(drop.x-.5)*22)*z,dy=(240+v*4)*z
      drop.x+=dx*dt/w;drop.y+=dy*dt/h
      if(drop.y>1){drop.y-=1;drop.x=random()}
      const x=drop.x*w,y=drop.y*h,r=z*(layer?3.4:2.1)
      g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)
     }
     g.fill()
    }
   }else{
    for(let layer=0;layer<3;layer++){
     const lo=[0,.55,.8][layer],hi=[.55,.8,1.1][layer]
     g.strokeStyle=`rgba(218,236,255,${(.18+layer*.16)*wet})`
     g.lineWidth=.7+layer*.6
     g.beginPath()
     for(let j=0;j<count;j++){
      const drop=drops[j],z=drop.depth
      if(z<lo||z>=hi)continue
      const dx=(-165+v*(drop.x-.5)*34)*z,dy=(840+v*8)*z
      drop.x+=dx*dt/w;drop.y+=dy*dt/h
      if(drop.y>1){drop.y-=1;drop.x=random()}
      const x=drop.x*w,y=drop.y*h,streak=.013+layer*.006
      g.moveTo(x,y);g.lineTo(x+dx*streak,y+dy*streak)
     }
     g.stroke()
    }
   }
   if(view===3){
    const base=h*(w<h?.526:.61)
    g.save();g.beginPath();g.rect(0,0,w,base);g.clip()
    const angle=-1.38+1.16*Math.cos(clock*5),arm=Math.min(.395*h,.46*w)
    if(t.id!==3){
     for(const b of beads){
      b.life-=dt*(.14+wet*.2);b.y-=(v*.0032+.008)*dt;b.x+=(b.x-.5)*v*.002*dt
      if(b.life<=0||b.y<0||b.x<0||b.x>1){b.x=random();b.y=.12+.84*random();b.life=.5+.5*random()}
      const bx=b.x*w,by=b.y*h
      for(const wx of [.29*w,.7*w]){
       const dx=bx-wx,dy=by-base,dist=Math.hypot(dx,dy)
       if(dist<arm&&Math.abs(Math.atan2(dy,dx)-angle)<.14){b.life=0;break}
      }
      if(b.life<=0)continue
      g.fillStyle=`rgba(210,232,250,${.38*wet*b.life})`
      g.beginPath();g.arc(bx,by,b.r,0,TAU);g.fill()
      g.fillStyle=`rgba(255,255,255,${.55*wet*b.life})`
      g.beginPath();g.arc(bx-b.r*.32,by-b.r*.32,b.r*.32,0,TAU);g.fill()
     }
    }
    g.strokeStyle='#191919';g.lineWidth=5
    for(const x of [.29*w,.7*w]){
     g.beginPath();g.moveTo(x,base);g.lineTo(x+arm*Math.cos(angle)*.36,base+arm*Math.sin(angle)*.36);g.stroke()
     g.lineWidth=3
     g.beginPath();g.moveTo(x+arm*Math.cos(angle)*.33,base+arm*Math.sin(angle)*.33)
     g.lineTo(x+arm*Math.cos(angle),base+arm*Math.sin(angle));g.stroke()
    }
    g.restore()
   }
  }
 }
 return {toggleMap:nav.toggle,metrics:()=>({...renderer.info.memory,programs:renderer.info.programs.length}),setQuality,customize:g=>car.customize(g),select,frame,clear,newRace(){clear();rivals.clear(world)},hit(s){rivals.hit(world,s)},impact(s){crashes.emit(t,s,car.paint.color)}}
}
