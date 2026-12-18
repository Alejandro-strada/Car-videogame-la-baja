import * as T from 'three'
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js'
import skyBytes from './media/sky.hdr'
import gravel from './media/road.webp'
import gravelNormal from './media/roadN.webp'
import rock from './media/rock.webp'
import rockNormal from './media/rockN.webp'
import soil from './media/mud.webp'
import land from './media/land.webp'
const loader=new T.TextureLoader()
function sample(url,linear=false){
 const t=loader.load(url);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 if(!linear)t.colorSpace=T.SRGBColorSpace
 t.userData.shared=true;return t
}
const roadTex=sample(gravel),normal=sample(gravelNormal,true),rockTex=sample(rock),rockN=sample(rockNormal,true),mud=sample(soil),plants=sample(land)
export function skyDome(){
 const data=new RGBELoader().setDataType(T.FloatType).parse(skyBytes.buffer)
 const bits=new Uint16Array(data.data.length)
 let high=0,at=0
 for(let i=0;i<bits.length;i++){
   if(i%4===0&&data.data[i]>high){at=i/4;high=data.data[i]}
   bits[i]=T.DataUtils.toHalfFloat(Math.min(data.data[i],12))
 }
 const env=new T.DataTexture(bits,data.width,data.height,T.RGBAFormat,T.HalfFloatType)
 env.flipY=true;env.needsUpdate=true;env.mapping=T.EquirectangularReflectionMapping
 env.minFilter=env.magFilter=T.LinearFilter;env.wrapS=T.RepeatWrapping
 const rot=((at%data.width)/data.width-.5)*Math.PI*2+.98
 const uniforms={haze:{value:new T.Color()},night:{value:0},clock:{value:0},dusk:{value:0},wet:{value:0},dust:{value:0},panorama:{value:env},angle:{value:rot},sun:{value:new T.Vector3(.556,.326,-.831).normalize()}}
 const sky=new T.Mesh(new T.SphereGeometry(1530,48,28),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms,
  vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;uniform float wet,dust,angle,clock,dusk,night;uniform vec3 sun,haze;uniform sampler2D panorama;
  float hash(vec2 p){vec3 f=fract(p.xyx*vec3(.1031,.1030,.0973));f+=dot(f,f.yzx+33.33);return fract((f.x+f.y)*f.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
  void main(){
   vec3 d=normalize(dir);float y=max(0.,d.y),light=max(0.,dot(d,sun));
   vec2 uv=vec2(.5+(atan(d.z,d.x)+angle)*.159155,.5+asin(min(y,.9999))*.31831*(.38+.62*smoothstep(.32,.99,y)));
   vec3 photo=texture2D(panorama,vec2(uv.x,.602+y*.37)).rgb;
   vec2 p=d.xz/(y+.05)*vec2(1.55,2.69)+clock*vec2(.008,.004);
   float f=0.,amp=.52;
   for(int i=0;i<6;i++){f+=noise(p)*amp; p=mat2(1.92,.74,-.74,1.92)*p+1.45; amp*=.49;}
   vec3 col=mix(vec3(.78,.62,.47),vec3(.054,.215,.39),smoothstep(.01,.4,y));
   col+=min(photo,vec3(1.))*.21;
   col=mix(col,vec3(.97,.8,.65),smoothstep(.518,.804,f)*smoothstep(.05,.25,y));
   col=mix(haze,col,smoothstep(.0,.18,y));
   float cloud=smoothstep(.42,.77,f)*smoothstep(.025,.17,y);
   vec3 sunset=mix(vec3(1.86,.65,.24),vec3(.015,.098,.165),smoothstep(.016,.32,y));
   sunset=mix(sunset,vec3(.43,.24,.24)+vec3(1.35,.49,.14)*pow(light,6.),cloud);
   col=mix(col,sunset,dusk*.88);
   col+=dusk*vec3(1.,.41,.09)*(1.09*pow(light,40.)+2.8*pow(light,400.));
   col+=vec3(1.,.62,.23)*(.38*pow(light,12.)+1.61*pow(light,230.))+vec3(14.,10.,5.)*smoothstep(.99961,.9998,light);
   vec3 clouds=vec3(.2+.46*f+.56*smoothstep(.29,.74,f));
   col=mix(col,vec3(.18,.25,.33)*(.12+clouds.g*1.36)+.26*exp(-y*12.),wet);
   col=mix(col,vec3(.56,.651,.71),wet*(1.-smoothstep(.03,.25,y))*.91);
   col=mix(col,vec3(1.,.54,.205)*(.78+.45*clouds.g),dust*.97);
   // Blend distant crests into the weather instead of outlining them in fog.
   col=mix(col,vec3(.527,.624,.701),wet*.88*(1.-smoothstep(.02,.37,y)));
   col=mix(col,vec3(.768,.445,.191),dust*.87*(1.-smoothstep(.0,.42,y)));
   vec3 midnight=mix(vec3(.042,.065,.14),vec3(.002,.005,.021),smoothstep(.0,.5,y));
   midnight+=vec3(.72,.85,1.)*smoothstep(.9994,.99985,light);
   if(night>.01){
    vec2 star=vec2(atan(d.z,d.x),asin(clamp(d.y,-1.,1.)))*134.;
    float point=1.-smoothstep(.012,.155,length(fract(star)-.5));
    midnight+=vec3(.68,.83,1.)*point*step(.982,hash(floor(star)))*smoothstep(.04,.35,y)*(1.-wet);
   }
   col=mix(col,midnight,night);
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 }))
 sky.renderOrder=-5;return {sky,uniforms,env,rot}
}
export function terrain(t){
 const cardones=t.id===0
 const rivalLights={value:Array.from({length:7},()=>new T.Vector4())}
 let time={value:0},wet={value:0},lamps={value:new T.Vector4()},glow={value:0}
 const road=new T.MeshStandardMaterial({map:roadTex,side:T.DoubleSide,normalMap:normal,normalScale:new T.Vector2(.8,.8)})
 const earth=new T.MeshStandardMaterial({map:t.id===2||t.id===4?plants:mud,normalMap:rockN,normalScale:new T.Vector2(.65,.65),color:[0xffd1a4,0xffe8c8,0xffcf90,0xffffff,0x7ea277,0x736769][t.id],side:T.DoubleSide})
 earth.color.multiplyScalar(1.77)
 if(t.id===3){earth.map=null;earth.color.set(0xdceaff)}
 earth.customProgramCacheKey=()=>"earth-"+t.id
 earth.onBeforeCompile=sh=>{
  sh.uniforms.moisture=wet;sh.uniforms.sand={value:mud};sh.uniforms.stone={value:rockTex}
  sh.vertexShader='varying vec3 earthPoint;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n earthPoint=position;')
  sh.fragmentShader='varying vec3 earthPoint;uniform float moisture;uniform sampler2D sand,stone;\n'+sh.fragmentShader
   .replace('#include <map_fragment>',t.id===3?`
    vec2 p=earthPoint.xz;
    float drift=.5+.32*sin(p.x*.13+p.y*.07)+.18*cos(p.y*.29-p.x*.19);
    float micro=fract(sin(dot(floor(p*18.),vec2(12.9898,78.233)))*43758.5453);
    vec3 snowBase=mix(vec3(.74,.84,.96),vec3(1.,1.,1.),smoothstep(.2,.88,drift));
    snowBase+=vec3(.12,.14,.18)*step(.972,micro);
    diffuseColor.rgb*=snowBase;
   `:`
    vec2 p=earthPoint.xz;
    vec3 macro=texture2D(sand,p*.024).rgb;
    vec3 mid=texture2D(sand,p*.115).rgb;
    vec3 rockD=texture2D(stone,p*.075).rgb;
    float grit=fract(sin(dot(floor(p*14.),vec2(12.9898,78.233)))*43758.5453);
    ${cardones?`
    vec3 macroTint = mix(macro, mid, 0.68);
    vec3 bankColor = mix(macroTint, rockD, smoothstep(0.17, 0.43, macro.r) * 0.28);
    diffuseColor.rgb *= bankColor * (1.14 + 0.16 * grit) * (1.0 - 0.20 * moisture);
    `:`
    diffuseColor.rgb*=clamp(.64+1.65*macro.g,.62,1.38)*clamp(.78+.95*mid.r,.72,1.28);
    diffuseColor.rgb=mix(diffuseColor.rgb,rockD*1.45,smoothstep(.52,.82,macro.r)*.45);
    diffuseColor.rgb*=.92+.18*grit;
    diffuseColor.rgb*=1.-.26*moisture;
    `}
   `)
   .replace('#include <roughnessmap_fragment>',t.id===3?`
    float sparkle=fract(sin(dot(floor(earthPoint.xz*24.),vec2(41.1,91.7)))*19374.2);
    float roughnessFactor=mix(.82,.14,step(.965,sparkle));
   `:`
    float roughnessFactor=.94-.32*moisture;
   `)
 }
 const dry=new T.Color([0xffdea4,0xffefca,0xffc99d,0xffffff,0xffecd3,0x66616b][t.id]).multiplyScalar(1.94),damp=new T.Color(0xc4a79a)
 road.customProgramCacheKey=()=>"route-"+t.id
 road.onBeforeCompile=sh=>{
  sh.uniforms.rivalLights=rivalLights;sh.uniforms.time=time;sh.uniforms.lampFrame=lamps;sh.uniforms.glow=glow
  sh.vertexShader='varying vec3 routePoint;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n routePoint=position;')
  sh.uniforms.moisture=wet;sh.uniforms.sand={value:mud};sh.uniforms.verge={value:earth.map||mud}
  sh.fragmentShader='varying vec3 routePoint;uniform float time;uniform vec4 rivalLights[7];uniform vec4 lampFrame;uniform float glow;uniform float moisture; uniform sampler2D sand,verge;\n'+sh.fragmentShader
   .replace('#include <map_fragment>',`
    vec2 q=vMapUv;
    // Break up repeating tiles with soil sampled in world coordinates.
    vec2 ground=routePoint.xz;
    vec3 macro=texture2D(sand,ground*.037).rgb;
    vec3 soil=texture2D(sand,q*vec2(3.7,3.9)).rgb;
    vec3 detail=texture2D(map,q*vec2(5.2,5.2)).rgb;
    vec3 large=texture2D(map,q*.79).rgb;
    ${cardones?`
    // Anchor the two wheel ruts to the landscape across the lap seam.
    float leftOffset  = 0.018 * sin(ground.x * 0.1 + ground.y * 0.05);
    float rightOffset = 0.018 * sin(ground.x * 0.12 + ground.y * 0.04);
    float leftDistance = q.x - 0.445 + leftOffset;
    float rightDistance = q.x - 0.555 + rightOffset;
    float leftMask = 1.0 - smoothstep(0.005, 0.023, abs(leftDistance));
    float rightMask = 1.0 - smoothstep(0.004, 0.024, abs(rightDistance));
    float rut = max(leftMask, rightMask);
    float rutSlope = 11.0 * (leftDistance * leftMask + rightDistance * rightMask);
    float shoulder = smoothstep(0.29, 0.49, abs(q.x - 0.5) + (macro.g - 0.12) * 0.09);
    float roughEdge=shoulder;
    `:`
    float shift=.012*sin(q.y*1.12)+.018*sin(q.y*.41)+.033*(macro.g-.12);
    float r=q.x+shift;
    float lane=abs(fract((r-.012)*3.)-.5);
    float line=lane-.165;
    float rut=1.-smoothstep(.018,.105,abs(line));
    float grooves=sin(r*1360.+q.y*.3)*sin(r*851.+q.y*.6);
    float vergeWidth=abs(q.x-.5)+.027*sin(q.y*2.8)+.34*(macro.g-.11)+.21*(soil.g-.11);
    float roughEdge=smoothstep(.28,.49,vergeWidth);
    float tread=smoothstep(.25,.77,abs(sin(q.y*169.+abs(line)*32.)))*(1.-smoothstep(.002,.005,fwidth(q.y)));
    `}
    // Pool in the wheel channels, with ragged edges where gravel breaks the surface.
    float pools=.5+.21*sin(q.y*12.2+sin(q.x*36.))+.16*sin(q.x*31.+q.y*19.)+.15*cos(q.y*8.7-q.x*14.3)+.09*cos(q.x*59.+q.y*43.);
    float puddle=moisture*smoothstep(.56,.99,pools+.17*rut+(large.g-.118)*1.55+.58*(detail.g-.11)-roughEdge*.21);
    ${cardones?`
    vec3 edgeSoil=texture2D(verge,ground*.115).rgb;
    float dampPatch = moisture * smoothstep(0.08, 0.24, macro.g + rut * 0.10);
    vec3 clay = mix(detail, soil, 0.29 + 0.47 * rut);
    clay *= clamp(0.72 + large.g * 2.15, 0.72, 1.25);
    clay *= clamp(0.76 + macro.g * 1.75, 0.76, 1.28);
    clay = mix(clay * (1.0 - 0.19 * rut), edgeSoil, shoulder);
    clay *= 1.0 - 0.17 * dampPatch - 0.30 * puddle;
    `:`
    vec3 clay=mix(detail,soil,.22+.29*roughEdge)*clamp(.71+large.g*2.8,.7,1.34);
    clay*=clamp(.76+1.96*macro.g,.74,1.39);
    clay*=1.-rut*(.23+.067*grooves+.105*tread)-.37*puddle;
    clay*=1.+.105*smoothstep(.05,.12,abs(line))-.14*roughEdge;
    clay=mix(clay,texture2D(verge,q*vec2(1.9,2.1)).rgb,roughEdge*.83);
    ${t.id===3?'clay=mix(vec3(.78,.86,.95),vec3(.44,.57,.72),rut*(1.-roughEdge))*(.76+detail.g*1.15);':t.id===5?'clay=vec3(.23+detail.g*.36)+vec3(2.8,2.2,.8)*step(abs(q.x-.5),.006)*step(.45,fract(q.y*3.));':''}
    `}
    float grit=smoothstep(.105,.21,detail.r+soil.r*.19);
    clay*=1.+(grit-.48)*${cardones?'.10':'.25'}*(1.-puddle);
    ${t.id===5?'clay+=vec3(.9)*smoothstep(.457,.461,abs(q.x-.5))*(1.-smoothstep(.468,.471,abs(q.x-.5)));':''}
    diffuseColor.rgb*=clay;
   `)
   .replace('#include <roughnessmap_fragment>',`
    ${cardones?`
    float dirtRoughness = mix(0.92, 0.58, dampPatch);
    float roughnessFactor = mix(dirtRoughness, 0.13, puddle);
    `:t.id===3?'float roughnessFactor=mix(.78,.18,rut*(1.-roughEdge));':'float roughnessFactor=mix(.95-.26*moisture,.12,puddle);'}
   `)
   .replace('#include <normal_fragment_maps>',`
    vec3 mapN=texture2D(normalMap,vNormalMapUv*vec2(5.2,5.2)).xyz*2.-1.;
    ${cardones?`
    mapN.xy*=normalScale*(1.-.96*puddle)*(.95-.30*rut+.18*roughEdge);
    mapN.x+=rutSlope*(1.-puddle);
    `:`
    mapN.xy*=normalScale*(1.-.96*puddle)*(.82+roughEdge*.56);
    mapN.x+=sign(lane-.165)*sign(fract((r-.012)*3.)-.5)*rut*(1.-rut)*.53*(1.-puddle);
    `}
    // Expanding rings anchored to the track, with independent timing per cell.
    if(puddle>.04){
     vec2 cell=routePoint.xz*3.7;
     vec2 seed=fract(sin(floor(cell)*mat2(13.31,71.8,23.17,57.91))*4375.21);
     float age=fract(time*1.8+seed.x);
     vec2 delta=fract(cell)-.28-.44*seed;
     float radius=length(delta);
     float wave=radius-age*.31;
     mapN.xy+=delta/(radius+.001)*sin(wave*71.)*exp(-abs(wave)*24.)*(1.-age)*.22*puddle;
    }
    normal=normalize(tbn*mapN);
   `)
   .replace('#include <opaque_fragment>',`
    vec2 offset=routePoint.xz-lampFrame.xy;
    float longitudinal=dot(offset,lampFrame.zw);
    float across=abs(dot(offset,vec2(-lampFrame.w,lampFrame.z)));
    float lightTrail=exp(-6.4*abs(across-.57)-abs(longitudinal-3.)*.94);
    float beams=smoothstep(1.2,3.3,-longitudinal)*exp(-abs(longitudinal+4.)*.11)*exp(-.83*abs(across-.82));
    outgoingLight+=vec3(1.,.021,.004)*glow*lightTrail*(.17+1.83*puddle)*moisture;
    outgoingLight+=vec3(.82,.59,.28)*beams*(.035+.26*moisture)*(.74+detail.r);
    ${t.id===5?`
    float post=round((vMapUv.y*16.-16.)/31.);
    vec2 field=vec2((vMapUv.x-.5)*16.-(mod(post,2.)*2.-1.)*7.25,vMapUv.y*16.-16.-post*31.);
    outgoingLight+=vec3(1.,.56,.2)*.44*exp(-dot(field,field)*.041)*(.37+grit*.26);
    `:''}
    if(moisture>.04){
     float reflected=0.;
     for(int i=0;i<7;i++){
      vec4 lamp=rivalLights[i];
      vec2 delta=routePoint.xz-lamp.xy;
      float behind=dot(delta,lamp.zw);
      if(behind<1.8||behind>10.)continue;
      float side=abs(dot(delta,vec2(-lamp.w,lamp.z)));
      reflected+=exp(-abs(side-.58)*5.-(behind-1.8)*.57);
     }
     outgoingLight+=vec3(1.,.034,.012)*reflected*moisture*(.22+2.3*puddle)*(.52+grit);
    }
    #include <opaque_fragment>
   `)
 }
 return {rivalLights,time,road,earth,dry,mud:damp,wet,lamps,glow}
}
export function stoneMaterial(){
 const m=new T.MeshStandardMaterial({map:rockTex,normalMap:rockN,normalScale:new T.Vector2(.83,.83),roughness:.91,side:T.DoubleSide})
 m.color.multiplyScalar(2.55)
 m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`
   vec3 stone=texture2D(map,vMapUv).rgb;
   diffuseColor.rgb*=stone*(.56+texture2D(map,vMapUv*3.37).rgb*4.2);
 `)}
 return m
}
