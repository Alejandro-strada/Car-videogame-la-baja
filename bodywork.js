import * as T from 'three'

// Opaque panels and fittings are merged in body coordinates. Deform the
// fittings with the same field as the paint, leaving hubs and cockpit alone.
export function bodywork(body,l,w,paint,lights){
 const dents={value:new T.Vector4(0,0,0,0)},size={value:new T.Vector2(l,w)}
 const installed=new Set()
 body.traverse(o=>{
  if(!o.isMesh||installed.has(o.material))return
  const m=o.material
  installed.add(m)
  const finish=m===paint
  m.customProgramCacheKey=()=>finish?'paint-dents':'body-dents'
  m.onBeforeCompile=shader=>{
   shader.uniforms.dents=dents
   shader.uniforms.sizeOfCar=size
   shader.vertexShader=`uniform vec4 dents;
    uniform vec2 sizeOfCar;
    varying vec4 panel;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     panel=vec4(position,0.);
     if(dot(dents,vec4(1.))>.0){
      float endHit=(position.z<0.?dents.x:dents.y)*smoothstep(sizeOfCar.x-.95,sizeOfCar.x+.08,abs(position.z));
      float sideHit=(position.x<0.?dents.z:dents.w)*smoothstep(sizeOfCar.y-.33,sizeOfCar.y,abs(position.x));
      sideHit*=1.-smoothstep(.81,1.32,position.y);
      float wave=sin(position.x*8.+position.y*6.)*.52+sin(position.z*17.+position.y*21.)*.41;
      transformed.z-=sign(position.z)*endHit*(.275+.032*wave+.052*position.x);
      transformed.x-=sign(position.x)*sideHit*(.092+.031*wave+.072*cos(position.z*1.76));
      transformed.y+=endHit*(.054*wave+.13*smoothstep(.68,1.03,position.y))+.024*sideHit*wave;
      panel.w=max(endHit,sideHit);
     }`)
   if(finish){
    shader.fragmentShader='varying vec4 panel;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     if(panel.w>.04){
      float r=panel.z+panel.x*1.36;
      float v=panel.y*4.3+sin(r*3.3)*.17+r*.22;
      float scrape=sin(v*39.)*.42+.25*cos(v*74.+r*2.8)+.17*sin(r*82.+v*33.);
      float grit=fract(sin(dot(floor(vec2(r*246.,v*96.)),vec2(22.17,12.43)))*3662.98);
      float worn=smoothstep(.76,.94,scrape+grit*.33+panel.w*.44);
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.42*panel.w),vec3(.33,.31,.27)*(.36+grit),worn*smoothstep(.045,.35,panel.w));
     }`)
   }
  }
 })
 for(const f of lights)f.userData.depth=f.position.z
 return function update(s){
  const value=dents.value
  value.set(s.dentFront||0,s.dentRear||0,s.dentLeft||0,s.dentRight||0)
  for(const f of lights){
   const dent=f.userData.front?value.x:value.y
   f.position.z=f.userData.depth-Math.sign(f.userData.depth)*dent*.29
   f.visible=dent<.52||f.position.x>0&&dent<.83
  }
 }
}
