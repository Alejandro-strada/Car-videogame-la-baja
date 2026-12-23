import {tuneForRally} from './tuning.mjs'
import {cars} from './sim.mjs'
const key='baja-taller-1'
export const catalog={
 engine:['Motor',450],suspension:['Suspensión',300],brakes:['Frenos',300],tires:['Neumáticos',400]
}
export const finishes={
 paint:['Pintura',['Original','Rojo','Azul','Marfil','Negro','Esmeralda']],
 livery:['Franjas',['De serie','Marfil y oro','Carbón y rojo','Azul y cielo']],
 rim:['Rines',['Original','Oro','Grafito','Plata']],
 decal:['Dorsal',['Original','Dorado','Oculto']],
 wing:['Alerón',['De serie','Competición']]
}
export const profile={xp:0,credits:400,garage:{},owned:[]}
if(typeof window!=="undefined")try{Object.assign(profile,JSON.parse(localStorage.getItem(key)))}catch{}
export function save(){if(typeof window==="undefined")return false;try{localStorage.setItem(key,JSON.stringify(profile));return true}catch{return false}}
export const level=()=>1+Math.floor(profile.xp/500)
export const setup=id=>profile.garage[id]??(profile.garage[id]={})
export const owned=id=>!cars[id].cost||profile.owned.includes(id)
export function tune(id){
 const c=cars[id],g=setup(id)
 return tuneForRally({...c,acc:c.acc*(g.engine?1.1:1),max:c.max*(g.engine?1.05:1),grip:c.grip*(g.tires?1.09:1),braking:g.brakes?1.19:1,damping:g.suspension?.65:1},g)
}
export function reward(place,laps,level,drift){
 const xp=Math.floor((90+level*20+Math.min(120,drift*.4)+(place===1?80:0))*laps)
 const credits=Math.round(xp*1.8)
 profile.xp+=xp;profile.credits+=credits
 return {xp,credits,saved:save()}
}
