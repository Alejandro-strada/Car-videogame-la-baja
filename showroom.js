import * as T from 'three'
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js'

// Reframe the car between the controls at any angle, even during a drag.
export function showroom(camera){
 const point=new T.Vector3()
 return (car,rect)=>{
  camera.clearViewOffset()
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  car.group.updateMatrixWorld()
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity
  for(const x of [-1,1])for(const z of [-1,1]){
   for(const [w,y,l] of [[car.w,.37,car.l+.14],[car.w,1,car.l],[car.w-.21,car.h,.72],[car.w,.01,car.ax]]){
    point.set(x*w,y,z*l).applyMatrix4(car.group.matrixWorld).project(camera)
    minX=Math.min(minX,point.x);maxX=Math.max(maxX,point.x)
    minY=Math.min(minY,point.y);maxY=Math.max(maxY,point.y)
   }
  }
  const zoom=Math.min(1.26,2*rect.w/(maxX-minX),2*rect.h/(maxY-minY))
  const dx=.5-rect.x+(maxX+minX)*.25*zoom
  const dy=.5-rect.y-(maxY+minY)*.25*zoom
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(camera.fov)*.5)/zoom))
  camera.setViewOffset(innerWidth,innerHeight,innerWidth*dx,innerHeight*dy,innerWidth,innerHeight)
 }
}

// Depth-aware background blur. Reject samples in the focal plane to
// keep foreground details like the fenders and grille sharp.
export function lensPass(){
 return new ShaderPass({
  uniforms:{
   tDiffuse:{value:null},depthMap:{value:null},focus:{value:10},
   lens:{value:new T.Vector4()},golden:{value:0}
  },
  vertexShader:`varying vec2 coord;
   void main(){
    coord=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform sampler2D tDiffuse,depthMap;
   uniform float focus,golden;
   uniform vec4 lens;
   varying vec2 coord;
   float distanceAt(vec2 uv){
    float d=texture2D(depthMap,uv).r;
    return lens.x*lens.y/(lens.y+(lens.x-lens.y)*d);
   }
   void main(){
    float z=distanceAt(coord);
    float amount=smoothstep(2.55,11.,z-focus);
    vec3 color=texture2D(tDiffuse,coord).rgb;
    if(amount>.001){
     vec3 sum=color;
     float count=1.;
     vec2 v=vec2(.995,.101);
     for(int i=0;i<19;i++){
      float radius=sqrt((float(i)+.5)/19.);
      vec2 p=coord+lens.zw*v*radius*amount;
      float weight=smoothstep(2.4,5.9,distanceAt(p)-focus);
      sum+=texture2D(tDiffuse,p).rgb*weight;
      count+=weight;
      v=mat2(-.73737,-.67549,.67549,-.73737)*v;
     }
     color=mix(color,sum/count,amount);
    }
    vec3 graded=color*vec3(1.09,.99,.91);
    graded=mix(graded,graded*vec3(.79,.94,1.1),1.-smoothstep(.0,.24,graded.g));
    color=mix(color,graded,golden);
    gl_FragColor=vec4(color,1.);
   }`
 })
}
