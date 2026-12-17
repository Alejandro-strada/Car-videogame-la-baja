import {Vector3,CatmullRomCurve3} from 'three'
export const cars=[
 {name:'Cimarrón GT',country:'Estados Unidos',year:1969,motor:'V8',color:0x778045,acc:9,max:55,turn:1,grip:.93,desc:'Potencia en rectas'},
 {name:'Stella RS',country:'Italia',year:1972,motor:'V4',color:0xd62619,acc:9.7,max:48,turn:1.2,grip:1.17,desc:'Agarre en curvas'},
 {name:'Kitsune Z',country:'Japón',year:1971,motor:'L6',color:0xef921c,acc:10.1,max:52,turn:1.08,grip:.86,desc:'Derrape ágil'},
 {name:'Mustang Boss 429',country:'EE. UU.',year:1969,motor:'V8',color:0x6e7141,acc:9.4,max:56,turn:1.04,grip:.98,desc:'Potencia y derrape'}]
cars.push(
 {name:'Cóndor RX',country:'México',year:1976,motor:'V8',color:0x158483,acc:10.6,max:57,turn:1.02,grip:1.04,desc:'Raid · 800 CR',cost:800},
 {name:'Fulmine 1600',country:'Italia',year:1974,motor:'V4',color:0xf2e6cb,acc:11,max:52,turn:1.18,grip:1.13,desc:'Grupo 4 · 1200 CR',cost:1200})
export const tracks=[
 {name:'Los Cardones',zone:'San Felipe',level:'Fácil',w:8.5,seed:124,sky:[0,2,0,1,0],points:[[0,0],[0,-220],[65,-364],[265,-495],[481,-450],[610,-275],[595,-120],[400,96],[391,271],[213,385],[40,294]]},
 {name:'Costa Brava',zone:'Ensenada',level:'Media',w:7.6,seed:586,sky:[1,0,2,0,1],points:[[0,0],[0,-190],[75,-310],[32,-461],[92,-595],[330,-664],[500,-572],[545,-340],[363,-275],[354,-80],[512,-18],[674,192],[527,358],[291,290],[114,390],[10,235]]},
 {name:'Sierra Roja',zone:'San Pedro Mártir',level:'Difícil',w:7,seed:292,sky:[2,1,0,1,2],points:[[0,0],[0,-180],[-122,-290],[-113,-455],[97,-611],[180,-492],[105,-328],[232,-227],[358,-485],[554,-559],[688,-435],[500,-215],[724,-110],[779,83],[595,160],[400,16],[256,176],[442,372],[365,516],[91,448],[-111,277]]}]
tracks.push(
 {name:'Alpes Blancos',zone:'Suiza · Nieve',level:'Difícil',w:8.4,seed:901,sky:[1,0,2,1,0],traction:.76,points:[[0,0],[0,-240],[130,-380],[310,-335],[410,-472],[560,-394],[542,-146],[720,-54],[695,208],[522,267],[401,82],[292,139],[310,334],[123,390],[12,236]]},
 {name:'Monte Sakura',zone:'Japón · Bosque',level:'Media',w:7.9,seed:477,sky:[0,1,0,2,0],traction:.95,points:[[0,0],[0,-198],[122,-287],[265,-177],[360,-303],[554,-356],[674,-217],[589,-75],[671,120],[512,300],[330,263],[245,88],[146,179],[73,294],[0,201]]},
 {name:'Ruta Nocturna',zone:'Italia · Asfalto',level:'Difícil',w:8,seed:391,sky:[0,1,0,2,0],traction:1.17,points:[[0,0],[0,-278],[144,-426],[381,-401],[566,-284],[515,-113],[688,26],[609,212],[403,137],[253,242],[115,319],[8,194]]})
export const TAU=2*Math.PI,clamp=(n,l=0,h=1)=>Math.min(h,Math.max(l,n)),mix=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function rng(s){return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)}
export function route(id){
 const t=tracks[id],curve=new CatmullRomCurve3(t.points.map(([x,z])=>new Vector3(x,0,z)),true)
 curve.arcLengthDivisions=4000
 const L=curve.getLength(),n=Math.round(L/2),ds=L/n
 const list=Array.from({length:n},(_,i)=>{
   let p=curve.getPointAt(i/n),v=curve.getTangentAt(i/n),a=i/n*TAU
   p.y=([4,3,14,19,9,4][id]*Math.sin(a*2)+[1.8,2.4,4,5,3,1][id]*Math.sin(a*5)+1.2*Math.sin(9*a))
   // Place shallow crests on the unpaved stages. The rendered road, wheels
   // and takeoff logic all use the same distance along the lap.
   const x=(i*ds)%610-148
   if(id!==5&&i*ds<L-25&&Math.abs(x)<19)p.y+=.65*(1+Math.cos(x*Math.PI/19))
   return {x:p.x,y:p.y,z:p.z,a:Math.atan2(v.x,-v.z)}
 })
 function at(d,r=0){
  let f=(d%L+L)%L/ds,i=Math.floor(f)%n,u=f-Math.floor(f),p=list[i],q=list[(i+1)%n],a=p.a+wrap(q.a-p.a)*u
  return {x:mix(p.x,q.x,u)+r*Math.cos(a),y:mix(p.y,q.y,u),z:mix(p.z,q.z,u)+r*Math.sin(a),a,pitch:Math.atan(mix(q.y-list[(i+n-1)%n].y,list[(i+2)%n].y-p.y,u)/(2*ds))}
 }
 return {...t,id,L,list,n,ds,at}
}
export function forecast(t,d){
 let x=clamp((d>t.L?d%t.L:d)/t.L)*4,i=Math.floor(x),m=clamp((x-i-.42)/.57);m=m*m*(3-2*m)
 let v=[0,0,0]; v[t.sky[i]]=1-m;v[t.sky[Math.min(4,i+1)]]+=m
 return {wet:v[1],dust:v[2],type:v.indexOf(Math.max(...v))}
}
export const initial=()=>({damage:0,gear:1,shift:0,air:0,lift:0,hit:0,d:0,r:0,v:0,yaw:0,slip:0,steer:0,rot:0,slide:0,time:0,penalty:0,drift:0,off:false,peak:0})
export function reset(s){
 Object.assign(s,{r:0,v:0,gear:1,shift:0,steer:0,rot:0,yaw:0,slip:0,slide:0,off:false,air:0,lift:0,penalty:s.penalty+3})
}
// Velocities are resolved along the local tangent and across the track.
// The body rotates faster than the velocity vector when the rear tires slide.
export function step(s,t,c,input,h){
 const {gas,brake,hand,turn}=input,{wet,dust}=forecast(t,s.d)
 const grip=c.grip*(t.traction??1)*(1-.32*wet-.19*dust),off=Math.abs(s.r)>t.w-.45
 s.off=off;s.time+=h
 s.steer=mix(s.steer,turn,1-Math.exp(-h*(turn?7:11)))
 const speed=Math.abs(s.v),sliding=hand&&speed>5,against=s.slip*s.steer<-.01
 s.hit=Math.max(0,s.hit-h)
 s.shift=Math.max(0,s.shift-h)
 if(!s.shift){
  const gear=s.gear
  if(speed>[0,13,23,33,43,99][gear])s.gear++
  if(speed<[0,0,10,19,29,39][gear])s.gear--
  if(gear!==s.gear)s.shift=.19
 }
 const jump=(s.d%t.L)%610
 if(t.id!==5&&jump>=148&&jump<148+speed*h&&s.d%t.L<t.L-45&&speed>26&&!s.air)s.lift=speed*.061*(c.damping??1)
 s.lift-=9.81*h;s.air=Math.max(0,s.air+s.lift*h)
 if(!s.air)s.lift=0
 let drive=gas?c.acc*(1-(speed/c.max)**1.65):0
 drive*=gas*(s.shift>0?.21:1)*(1-s.damage*.12)
 if(brake) drive-=brake*(s.v>0?15*(c.braking??1)*(.7+.3*grip):5)
 if(gas&&s.v<0) drive+=7
 let drag=(.55+speed*.018+Number(off)*(.39*speed+2.8)+Number(hand)*6+Math.abs(s.slip)*speed*.21)
 s.v=clamp(s.v+drive*h,-9,c.max)
 s.v=Math.sign(s.v)*Math.max(0,Math.abs(s.v)-drag*h)
 // Lateral acceleration limits cornering at speed, independent of keyboard rate.
 const maxYaw=Math.min((1.52-.012*speed)*c.turn,18.8*grip/Math.max(speed,1))*clamp(speed/8)*(s.air>.04?.35:1)
 // A tap breaks rear traction. It returns gradually, faster under countersteer.
 s.slide=sliding?Math.min(1,s.slide+h*9):Math.max(0,s.slide-h*(against?4.8:2.5)*grip)
 let steer=s.steer*maxYaw*Math.sign(s.v)*(1+s.slide*(.68+.8*(1-grip)+(c.motor==='L6'?.13:c.motor==='V4'?-.19:0)))
 s.rot=mix(s.rot,steer,1-Math.exp(-h*(against?12:8)))
 let inertia=mix(7.25,1.45,s.slide)*grip+(against?4.6:0)
 s.slip=clamp((s.slip+s.rot*h)*Math.exp(-inertia*h),-.91,.91)
 if(speed<4)s.slip*=Math.exp(-9*h)
 let travel=s.yaw-s.slip
 let curve=wrap(t.at(s.d+2).a-t.at(s.d-2).a)/4
 let dd=h*s.v*Math.cos(travel)/clamp(1-s.r*curve,.7,1.35)
 s.r+=h*s.v*Math.sin(travel)
 let next=clamp(s.d+dd,0,t.total??t.L),delta=wrap(t.at(next).a-t.at(s.d).a)
 // Mild correction when the steering is released for digital keyboard controls.
 s.yaw=wrap(s.yaw+s.rot*h-delta)
 if(!turn&&!hand&&Math.abs(s.yaw)<1.35)s.yaw*=Math.exp(-h*clamp(speed/12)*1.85)
 s.d=next
 if(Math.abs(s.r)>t.w+2.1){
  s.r=Math.sign(s.r)*(t.w+2.09);s.yaw=-Math.sign(s.r*s.v)*.12;s.slip=s.rot=s.slide=0;s.v*=.46;s.damage=clamp(s.damage+.18);s.hit=.5
 }
 if(speed>9&&Math.abs(s.slip)>.23&&!off)s.drift+=speed*h
 s.peak=Math.max(s.peak,speed)
}
