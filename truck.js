import * as T from 'three'
import {mix,TAU} from './sim.mjs'

// Single-cab desert racer. All dimensions are metres in chassis space,
// front along -Z. The wheels, materials and damage field are shared.
export function truckBody(kit){
 const {movable,box,ring,cyl,add,grid,curve,trace,light,tex,mat,shell,body,paint,steel,chrome,ivory,dark,black,rubber,glass,head,tail,amber,decal,grime,bands,l,w,ax,lightModel}=kit
 const {sin,cos,PI}=Math
 const red=mat(0xbc2111,.27,.45),warm=mat(0xffb435,.3,.4),gun=mat(0x42484c,.8,.29)
 const sides=[-1,1]
 const hood=(z,x)=>1.178+.085*(z+l)/1.59+.032*(1-x*x)+.036*Math.exp(-(((Math.abs(x)-.81)/.124)**2))
 const edge=z=>.955+.092*Math.exp(-(((Math.abs(z)-ax)/.68)**2))-.039*(z/l)**8
 // Open bed, skid plates, frame rails and running boards.
 box(0,.583,0,1.36,.35,4.79,black,.07)
 box(0,.825,-.442,1.82,.71,1.99,paint,.065)
 box(0,.819,1.504,1.87,.122,1.93,gun,.032)
 box(0,.968,-1.71,1.55,.491,1.551,black,.06)
 box(0,.597,-2.367,1.51,.1,.664,steel,.036).rotation.x=.52
 for(let j=-6;j<=6;j++)box(j*.119,.902,1.48,.025,.024,1.89,steel)
 for(const z of [-ax,ax])cyl(0,.481,z,.071,1.87,gun,'x')
 grid(26,46,(f,u)=>{const z=mix(-l,-.88,f),x=u*2-1;return [x*edge(z),hood(z,x),z]},paint)
 box(0,1.293,-1.582,.81,.11,.84,dark,.054).rotation.x=.038
 for(let j=-2;j<=2;j++)box(0,1.349+j*.003,-1.58+j*.133,.722,.021,.079,gun,.009).rotation.x=-.19
 for(const side of sides){
  box(side*.603,.48,0,.132,.164,4.85,gun,.022)
  cyl(side*.945,.39,-.053,.054,1.81,steel)
  box(side*.95,.477,-.053,.27,.058,1.83,black,.017)
  // Rolled arches, dampers, mud flaps and long suspension links.
  for(const z0 of [-ax,ax]){
   const arch=(u,v)=>{
    const a=PI*u,r=.58+.093*v
    return [side*(edge(z0+r*cos(a))+.049-.018*v),.491+r*sin(a),z0+r*cos(a)]
   }
   grid(52,5,arch,dark)
   trace(u=>arch(u,0),.015,gun,36)
   for(let j=1;j<12;j++)cyl(...arch(j/12,.45),.012,.018,steel,'x',body,8)
   grid(52,2,(u,v)=>{
    const [x,y,z]=arch(u,0)
    return [x-side*v*.45,y-.008*v,z]
   },black)
   curve([[side*.34,.58,z0-.34],[side*.88,.43,z0],[side*.34,.58,z0+.36]],.034,steel)
   for(const j of [-1,1]){
    cyl(side*.71,.742,z0+j*.12,.046,.523,warm,'y').rotation.x=j*.28
    cyl(side*.71,.484,z0+j*.053,.022,.19,chrome,'y')
   }
   box(side*.917,.369,z0+.557,.35,.47,.038,black,.008).rotation.x=-.16
   box(side*.917,.247,z0+.592,.34,.038,.041,red)
  }
  const panel=(z,y,offset=0)=>[side*(edge(z)+offset+.014*sin(PI*y)),y,z]
  grid(216,10,(f,u)=>{
   const z=mix(-l,l,f),d=Math.abs(Math.abs(z)-ax)
   const bottom=d<.58?.491+Math.sqrt(.58**2-d*d):.49
   return panel(z,mix(bottom,z<-.88?hood(z,1):1.256,u))
  },paint)
  trace(f=>{const z=mix(-l,l,f);return panel(z,1.171,.018)},.015,chrome,46)
  for(const z of [-.858,.534])trace(f=>panel(z,.516+f*.714,.007),.007,black)
  for(const i of [0,1,2])grid(44,2,(f,u)=>panel(mix(-.915,.916,f),.53+i*.045+u*.045,.008),[dark,red,warm][i])
  grid(22,12,(f,u)=>panel(-.128-(u-.5)*side*.57,.923+(f-.5)*.54,.012),decal)
  grid(14,46,(v,u)=>panel((2*u-1)*.935,mix(.46,.865,v),.019),grime)
  box(...panel(.332,1.105,.019),.046,.04,.187,chrome,.013)
  for(const [i,band] of bands.entries()){
   grid(32,3,(f,u)=>{
    const z=mix(-l,-.96,f),x=i?.685+.055*u:.476+.181*u
    return [side*x*edge(z),hood(z,x)+.008,z]
   },band)
   grid(28,2,(f,u)=>panel(.316+f*.52+u*.14,.68+(i?.184:.037)+u*(i?.048:.129)+f*.364,.014),band)
  }
  // Bed rails and triangulated roll cage.
  box(side*.938,1.244,1.523,.136,.082,1.97,paint,.029)
  box(side*.911,1.293,1.515,.167,.021,1.96,black,.008)
  curve([[side*.798,.864,1.89],[side*.786,1.296,1.523],[side*.712,1.791,.741],[side*.614,1.87,.615],[0,1.87,.615]],.049,gun)
  curve([[side*.72,.872,.704],[side*.712,1.79,.666]],.048,steel)
  curve([[side*.711,1.762,.691],[-side*.694,.963,.727]],.035,steel)
  box(side*.967,1.39,1.27,.032,.24,.481,black,.01)
  const numeral=tex(288,138,g=>{
   g.fillStyle='#ffdc64';g.textAlign='center';g.font='italic 900 139px sans-serif';g.fillText('78',144,122)
  })
  add(new T.PlaneGeometry(.454,.207),new T.MeshBasicMaterial({map:numeral,alphaTest:.5}),side*.985,1.39,1.27).rotation.y=side*PI/2
  // Cabin, pillars, windows with rubber seals and adjustable mirrors.
  const windowPoint=(u,v)=>[side*(.897-.142*v),1.26+.549*v,mix(-.937+.485*v,.563-.093*v,u)]
  grid(12,8,windowPoint,glass)
  for(const u of [0,1]){
   trace(v=>windowPoint(u,v),u?.075:.049,paint)
   trace(v=>windowPoint(u?.934:.04,v),.014,black)
   trace(v=>windowPoint(v,u),.021,black)
  }
  trace(v=>windowPoint(.75,v),.024,dark)
  curve([[side*.87,1.25,-.75],[side*1.119,1.386,-.694]],.021,steel)
  box(side*1.146,1.408,-.676,.207,.145,.128,dark,.051)
  box(side*1.146,1.413,-.608,.181,.114,.016,chrome,.007)
  box(side*.377,1.209,.293,.52,.62,.187,black,.073).rotation.x=.096
  box(side*.377,1.527,.326,.294,.228,.14,dark,.047)
  box(side*.461,1.981,-.394,.035,.126,.054,gun)
  box(side*.695,1.931,-.396,.035,.102,.054,gun)
  for(const z of [-2.16,-1.12])cyl(side*.699,hood(z,.7)+.01,z,.036,.025,chrome,'y')
 }
 // Roof lights, driver and sun strip.
 box(0,1.842,.016,1.639,.151,1.17,paint,.073)
 box(0,1.813,-.524,1.56,.046,.172,black,.018).rotation.x=.1
 box(0,1.945,-.403,1.517,.065,.109,gun,.03)
 for(let i=-2;i<=2;i++){
  const x=i*.295
  cyl(x,2.038,-.434,.122,.119,black)
  ring(x,2.038,-.494,.107,.012,steel)
  cyl(x,2.038,-.497,.099,.012,i%2?head:amber)
  for(let j=-1;j<=1;j++)box(x+j*.047,2.038,-.508,.006,.17,.007,dark)
 }
 for(const z of [-1,1]){
  const windowPoint=(f,u)=>[(u*2-1)*(.891-.131*f),1.249+.571*f,z<0?-.937+.485*f-.03*sin(u*PI):.563-.093*f]
  grid(22,24,windowPoint,glass)
  for(const j of [0,1])trace(u=>windowPoint(j,u),.034,paint)
 }
 movable(()=>{
 box(0,1.263,-.761,1.71,.191,.264,black,.051)
 ring(-.36,1.3,-.491,.144,.018,dark).rotation.x=-.26
 shell(-.371,1.304,.057,.221,.269,.175,dark)
 shell(-.371,1.596,.013,.162,.169,.159,ivory)
 shell(-.371,1.601,-.082,.144,.093,.108,black)
 })
 // Staggered spare tyres strapped into the bed.
 for(const side of sides){
  const x=side*.43,z=1.629
  cyl(x,1.083,z,.404,.251,rubber,'y')
  ring(x,1.177,z,.34,.061,rubber).rotation.x=PI/2
  cyl(x,1.193,z,.246,.049,steel,'y')
  cyl(x,1.215,z,.192,.025,gun,'y')
  cyl(x,1.237,z,.07,.032,chrome,'y')
  if(!lightModel)for(let j=0;j<36;j++){
   const a=TAU*j/36
   box(x+.39*cos(a),1.099,z+.39*sin(a),.05,.239,.05,rubber).rotation.y=-a
  }
  for(const sign of sides)curve([[x-.386*sign,.927,z-.355],[x-.239*sign,1.236,z-.236],[x+.241*sign,1.232,z+.231],[x+.38*sign,.927,z+.37]],.022,warm)
 }
 // Broad grille and a tubular front guard with an open centre.
 box(0,.945,-l+.042,1.861,.527,.184,paint,.073)
 box(0,.933,-l-.046,1.762,.353,.048,chrome,.021)
 box(0,.929,-l-.079,1.699,.32,.038,black,.009)
 for(let i=-3;i<=3;i++)box(0,.93+i*.036,-l-.107,1.191,.014,.019,gun)
 for(const s of sides){
  box(s*.73,.966,-l-.116,.268,.188,.046,head,.023)
  light(s*.73,.966,-l-.148,.69,true)
  box(s*.73,.815,-l-.113,.261,.043,.055,amber,.008)
  curve([[s*1.006,.618,-l+.247],[s*.932,.657,-l-.107],[s*.509,.646,-l-.18],[0,.644,-l-.183]],.057,steel)
  curve([[s*.572,.49,-l-.084],[s*.512,.837,-l-.208],[s*.412,.898,-l-.207],[0,.91,-l-.225]],.035,gun)
  cyl(s*.25,.818,-l-.245,.136,.092,dark)
  cyl(s*.25,.818,-l-.291,.12,.018,head)
  ring(s*.25,.818,-l-.309,.116,.012,chrome)
  ring(s*.534,.537,-l-.162,.058,.013,red)
 }
 box(0,.913,l-.059,1.938,.661,.147,paint,.063)
 box(0,1.212,l-.048,1.917,.066,.177,black,.018)
 box(0,.939,l+.034,1.465,.343,.047,dark,.031)
 box(0,.578,l+.048,1.956,.16,.223,steel,.044)
 for(const s of sides){
  box(s*.824,.921,l+.029,.178,.424,.067,dark,.024)
  for(const j of [-1,0,1])box(s*.824,.921+j*.124,l+.068,.143,.114,.03,j===1?amber:tail,.014)
  light(s*.824,.88,l+.112,.66,false)
  cyl(s*.64,.383,l-.103,.089,.523,chrome)
  cyl(s*.64,.383,l+.161,.073,.014,black)
 }
 const brand=tex(864,174,g=>{
  g.textAlign='center';g.fillStyle='#fee8bd';g.font='italic 900 108px sans-serif'
  g.fillText('L I N C E',432,106);g.font='900 41px sans-serif';g.fillStyle='#f7842c';g.fillText('B A J A   •   4 × 4',432,155)
 })
 const lettering=new T.MeshBasicMaterial({map:brand,alphaTest:.37})
 add(new T.PlaneGeometry(1.23,.258),lettering,0,.947,l+.064)
 add(new T.PlaneGeometry(.47,.113),lettering,0,1.032,-l-.127).rotation.y=PI
}
