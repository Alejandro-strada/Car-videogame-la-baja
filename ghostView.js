import * as T from 'three'
import {clamp} from './sim.mjs'

// Borrow the current vehicle's panels and wheels. The ghost owns no copies
// of the car buffers, never casts a shadow and never enters collision checks.
export function ghostView(scene){
 const outline=new T.Group()
 const tint=new T.MeshBasicMaterial({color:0x62ffec,transparent:true,depthWrite:false})
 tint.onBeforeCompile=shader=>{
  shader.vertexShader='varying float rim;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   rim=1.-abs(dot(normalize(normalMatrix*normal),normalize(mvPosition.xyz)));
  `)
  shader.fragmentShader='varying float rim;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   diffuseColor.a*=.23+pow(rim,2.)+.19*step(.67,fract(gl_FragCoord.y*.23));
   #include <opaque_fragment>
  `)
 }
 scene.add(outline)
 let last
 function draw(track,car,s,ghost){
  outline.visible=false
  if(!ghost||ghost.done)return
  const distance=Math.hypot(s.d-ghost.d,s.r-ghost.r)
  if(distance<1.75||distance>112)return
  if(last!==car){
   outline.clear();last=car
   for(const part of car.body.children){
    if(!part.isMesh||part.material!==car.paint&&part.material!==car.glass)continue
    outline.add(new T.Mesh(part.geometry,tint))
   }
   for(const {tire,hub} of car.wheels){
    const wheel=new T.Mesh(tire.children.find(o=>o.isMesh&&!o.material.transparent).geometry,tint)
    wheel.scale.copy(tire.scale);wheel.position.copy(hub.position)
    outline.add(wheel)
   }
  }
  const p=track.at(ghost.d,ghost.r)
  tint.opacity=.53*clamp((distance-1.75)/4)*clamp((112-distance)/34)
  outline.position.set(p.x,p.y+.016+ghost.air,p.z)
  outline.rotation.set(p.pitch,-p.a-ghost.yaw,0,'YXZ')
  outline.visible=true
 }
 return draw
}
