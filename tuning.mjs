// Per-car rally settings are separate from purchased upgrades.
export const controls={
 gearing:['Relación final',-3,3,0,'Más punta','Más salida'],
 lock:['Bloqueo del diferencial',1,9,5,'Giro libre','Tracción en recta'],
 bias:['Freno delantero',50,70,60,'Más giro','Más estabilidad'],
 spring:['Suspensión',1,9,5,'Suave','Firme']
}
export const compounds=['Mixtas','Grava','Nieve','Asfalto']
export function settings(g={}){
 const out={manual:!!g.manual,compound:compounds[g.compound]?Number(g.compound):0,tc:g.tc??true}
 for(const [k,[,min,max,base]] of Object.entries(controls)){
  const v=g[k]
  out[k]=Number.isInteger(v)&&v>=min&&v<=max?v:base
 }
 return out
}
export const valueText=(k,v)=>k==='bias'?v+'%':k==='lock'?v*10+'%':k==='spring'?v+'/9':v===0?'Serie':(v>0?'+':'')+v
export function tuneForRally(car,g){
 const cfg=settings(g)
 return {...car,...cfg,max:car.max*(1-.032*cfg.gearing),acc:car.acc*(1+.045*cfg.gearing),
  damping:(car.damping??1)*(1-.066*(cfg.spring-5)),turn:car.turn*(1-.014*(cfg.lock-5))}
}
