import * as T from 'three'

// Sample the landscape in the clear coat without changing the diffuse HDR lighting.
// Update one side per capture to avoid rendering six extra views per frame.
export function reflections(renderer,scene,mobile=false){
 const cube=new T.WebGLCubeRenderTarget(mobile?128:256,{type:renderer.extensions.has("EXT_color_buffer_float")?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const probe=new T.CubeCamera(.26,1900,cube)
 const strength={value:0}
 let face=0,last=-1,key=''
 function coat(material,glass){
  if(material.userData.reflective)return
  material.userData.reflective=true
  const panels=material.onBeforeCompile
  material.customProgramCacheKey=()=>glass?'rally-glass':'rally-coat'
  material.onBeforeCompile=shader=>{
   panels(shader)
   shader.uniforms.localScene={value:cube.texture}
   shader.uniforms.reflectivityScale=strength
   shader.fragmentShader='uniform samplerCube localScene; uniform float reflectivityScale;\n'+shader.fragmentShader
    .replace('#include <opaque_fragment>',`
     vec3 eye=normalize(vViewPosition);
     vec3 dir=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
     float grazing=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
     vec3 landscape=textureLod(localScene,dir,${glass?'.35':'.65'}).rgb;
     outgoingLight=mix(outgoingLight,min(landscape,vec3(6.)),reflectivityScale*(${glass?'.26+.54*grazing':'.06+.42*grazing'}));
     #include <opaque_fragment>
    `)
  }
  material.needsUpdate=true
 }
 return function update(car,stage,show,podium,quality,clock,cockpit){
  coat(car.paint,false);coat(car.glass,true)
  strength.value=cockpit?0:show?1:[0,0,.73,.98][quality]
  const next=stage+':'+show+':'+podium+':'+quality
  if(!strength.value||next===key&&(show||clock-last<(mobile?.105:quality===3?.026:.057)))return
  const shadows=renderer.shadowMap.autoUpdate
  renderer.shadowMap.autoUpdate=false
  car.group.visible=false
  probe.position.copy(car.group.position);probe.position.y+=1.09
  try{
   if(next!==key&&(!mobile||show||!key)){
    probe.update(renderer,scene);key=next;face=0
   }else{
    key=next
    probe.updateMatrixWorld()
    renderer.setRenderTarget(cube,face)
    renderer.render(scene,probe.children[face])
    face=(face+1)%6
   }
   last=clock
  }finally{
   renderer.setRenderTarget(null)
   renderer.shadowMap.autoUpdate=shadows
   car.group.visible=true
  }
 }
}
