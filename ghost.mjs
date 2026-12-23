import {clamp,mix,wrap} from './sim.mjs'

// A run uses a few samples per bend, rather than one per rendered frame.
// Store only forward progress so waiting on the grid cannot grow the file.
// Integers: elapsed ms incl. service, decimetres, cm, milliradians and cm.
const stamp=s=>Math.round(1000*(s.time+s.penalty))
const frame=s=>[stamp(s),Math.round(s.d*10),Math.round(s.r*100),Math.round(s.yaw*1000),Math.round(s.air*100)]
function valid(rows,total){
 return Array.isArray(rows)&&rows.length>=2&&rows.length<=2+Math.ceil(total/4)&&
  rows.every((r,i)=>Array.isArray(r)&&r.length===5&&r.every(Number.isFinite)&&
   (i===0?r[0]===0&&r[1]===0:r[1]>rows[i-1][1]&&r[0]>rows[i-1][0])&&
   Math.abs(r[2])<1400&&Math.abs(r[3])<3150&&Math.abs(r[4])<3000)&&
  Math.abs(rows.at(-1)[1]-total*10)<1
}
function sample(rows,column,x){
 let a=0,b=rows.length-1
 while(b-a>1){
  const m=(a+b)>>1
  if(rows[m][column]>x)b=m
  else a=m
 }
 const first=rows[a],last=rows[b]
 return [first,last,clamp((x-first[column])/(last[column]-first[column]))]
}
export function timeTrial(key,total,storage,show){
 let best=null,next=4
 const run=[[0,0,0,0,0]]
 const slot='baja-fantasma-1-'+key
 try{
  const rows=JSON.parse(storage?.getItem(slot)??'null')
  if(valid(rows,total))best=rows
 }catch{}
 function update(s){
  if(s.d>=next||s.d>=total){
   const current=frame(s)
   if(run.at(-1)[1]===current[1])run.pop()
   run.push(current)
   next=s.d+4
  }
  if(!best||!show)return null
  const ms=stamp(s)
  const [a,b,u]=sample(best,0,ms)
  const [c,d,v]=sample(best,1,10*s.d)
  return {
   d:mix(a[1],b[1],u)*.1,r:mix(a[2],b[2],u)*.01,
   yaw:a[3]*.001+u*wrap((b[3]-a[3])*.001),air:mix(a[4],b[4],u)*.01,
   delta:(ms-mix(c[0],d[0],v))*.001,done:ms>best.at(-1)[0]
  }
 }
 function save(){
  if(!storage||!valid(run,total)||best&&best.at(-1)[0]<=run.at(-1)[0])return false
  try{storage.setItem(slot,JSON.stringify(run));return true}catch{return false}
 }
 return {update,save,best:best?.at(-1)[0]*.001||null}
}
