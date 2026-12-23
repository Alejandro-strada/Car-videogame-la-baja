import * as T from 'three'

// One static distance field in world metres, never tiled. Its zero contour
// follows the intersection of the water plane and the sloping outer bank.
export function pacific(t,relief,time,wet){
 const size=768,spacing=1.75,originX=-330,originZ=-810
 const data=new Uint8Array(size*size).fill(255)
 const radius=37
 for(let d=0;d<t.L;d+=1.6){
  const level=t.at(d).y+9.6
  let low=t.w+2.4,high=48
  for(let k=0;k<9;k++){
   const x=(low+high)*.5
   if(relief(d,-x)+level>0)low=x
   else high=x
  }
  const p=t.at(d,-high)
  const cx=(p.x-originX)/spacing-.5,cz=(p.z-originZ)/spacing-.5
  for(let z=Math.max(0,Math.floor(cz-radius));z<=Math.min(size-1,cz+radius);z++){
   for(let x=Math.max(0,Math.floor(cx-radius));x<=Math.min(size-1,cx+radius);x++){
    const n=z*size+x,r2=(cx-x)**2+(cz-z)**2
    if(r2<data[n]*data[n]/47.5)data[n]=Math.min(255,Math.round(Math.sqrt(r2)*255/radius))
   }
  }
 }
 const coast=new T.DataTexture(data,size,size,T.RedFormat)
 coast.minFilter=coast.magFilter=T.LinearFilter;coast.needsUpdate=true
 const material=new T.ShaderMaterial({
  uniforms:{coast:{value:coast},clock:time,rain:wet,origin:{value:new T.Vector2(originX,originZ)},extent:{value:size*spacing}},
  vertexShader:`varying vec3 surface;
   void main(){
    surface=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);
   }`,
  fragmentShader:`uniform float clock,rain,extent;uniform vec2 origin;uniform sampler2D coast;
   varying vec3 surface;
   float hash(vec2 p){
    vec3 v=fract(p.xyx*vec3(.133,.173,.158));v+=dot(v,v.yzx+19.21);
    return fract((v.x+v.y)*v.z);
   }
   float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
   }
   void main(){
    vec2 p=surface.xz;
    float shore=texture2D(coast,(p-origin)/extent).r;
    float a=noise(vec2(p.x*.42,p.y*.085)+vec2(clock*.54,clock*.21));
    float b=noise(vec2(p.x*1.7,p.y*.63)-vec2(clock*.67,clock*.43));
    float c=noise(vec2(p.x*7.,p.y*1.92)+vec2(-clock*1.7,clock*.68));
    float breaker=sin(shore*51.+clock*1.84+3.*a+1.33*b);
    vec3 normal=normalize(vec3((a-.5)*.21+(c-.5)*.11+.046*sin(p.x*2.+b*5.-clock*1.9),1.,(b-.5)*.22+.055*breaker));
    vec3 eye=normalize(cameraPosition-surface);
    float fresnel=pow(1.-max(0.,dot(eye,normal)),3.);
    vec3 water=mix(vec3(.066,.62,.58),vec3(.007,.138,.228),smoothstep(.015,.9,shore+.2*a));
    water*=.77+.39*b+.28*c;
    vec3 sky=mix(vec3(.37,.72,.9),vec3(.39,.45,.53),rain);
    water=mix(water,sky,.33*fresnel);
    water=mix(water,vec3(.08,.19,.24),.42*rain);
    float crest=smoothstep(.56,1.03,breaker+.34*c-.3*b);
    float foam=(.85*crest+.47*c+.27*b)*(1.-smoothstep(.015,.205,shore));
    water=mix(water,vec3(.75,.96,.96),clamp(foam,0.,1.));
    vec3 halfway=normalize(eye+normalize(vec3(.53,.31,-.83)));
    water+=vec3(1.,.88,.66)*(1.-.84*rain)*1.8*pow(max(dot(normal,halfway),0.),255.);
    float fade=smoothstep(220.,1250.-rain*870.,distance(surface,cameraPosition));
    gl_FragColor=vec4(mix(water,sky,fade),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 material.addEventListener('dispose',()=>coast.dispose())
 return material
}
