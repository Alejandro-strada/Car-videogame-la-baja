import * as T from 'three'
import {clamp} from './sim.mjs'

// Tapered translucent plumes sit at the actual exhaust outlets. One
// shared shader follows the throttle cut and the brief boost flame.
export function exhaust(body,truck,l,w){
 const group=new T.Group()
 const flame=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  uniforms:{pulse:{value:0},time:{value:0},boost:{value:0}},
  vertexShader:`varying vec2 flameUV;
   void main(){
    flameUV=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec2 flameUV;
   uniform float pulse,time,boost;
   void main(){
    vec2 p=flameUV;
    float intensity=(1.-p.y)*(.71+.28*sin(12.*p.x+time*62.-p.y*18.));
    vec3 tip=mix(vec3(1.48,.13,.018),vec3(.074,.48,1.12),boost);
    vec3 core=mix(vec3(.29,.29,2.2),vec3(.69,1.43,2.1),boost);
    gl_FragColor=vec4(mix(tip,core,pow(1.-p.y,4.)),pulse*intensity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const geo=new T.CylinderGeometry(.007,.053,1,14,5,true)
 geo.translate(0,.5,0);geo.rotateX(Math.PI/2)
 for(const sign of [-1,1]){
  const o=new T.Mesh(geo,flame)
  o.position.set((truck?.64:w-.351)*sign,truck?.383:.304,l+.168)
  group.add(o)
 }
 group.visible=false;body.add(group)
 return function update(s,clock,show){
  const shift=!s.boosting&&s.v>16&&s.shift>.05&&s.rpm>.42
  group.visible=!show&&(s.boosting||shift)
  if(!group.visible)return
  const pulse=s.boosting?1:clamp((s.shift-.05)*9)
  flame.uniforms.time.value=clock
  flame.uniforms.pulse.value=pulse
  flame.uniforms.boost.value=s.boosting?1:0
  for(const [j,o] of group.children.entries()){
   o.position.z=l+.168-s.dentRear*.271
   o.scale.z=pulse*(s.boosting?.68:.295)*(.83+.24*Math.sin(117*clock+2.1*j))
   o.rotation.y=.023*Math.sin(81*clock+j)
   o.rotation.x=-.031+.019*Math.cos(68*clock+j)
  }
 }
}
