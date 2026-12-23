// Record each checkpoint once, even after reversing across it. Use race time
// including assistance penalties, so the sum of the splits matches the result.
export const SECTORS=3
export function lapClock(length,laps){
 const splits=[],completed=[],bestSectors=Array(SECTORS).fill(null)
 let previous={d:0,elapsed:0},lastTime=0,bestLap=null
 function update(s){
  const elapsed=s.time+s.penalty
  if(!Number.isFinite(s.d)||!Number.isFinite(elapsed)||elapsed<previous.elapsed)return []
  const events=[]
  while(splits.length<laps*SECTORS){
   const n=splits.length+1,checkpoint=n===laps*SECTORS?length*laps:length*n/SECTORS
   if(s.d<checkpoint)break
   const fraction=s.d>previous.d?Math.max(0,Math.min(1,(checkpoint-previous.d)/(s.d-previous.d))):1
   // The final checkpoint is clamped by the simulation at the finish line.
   // Use its exact official clock, rather than extrapolating a finish time.
   const at=n===laps*SECTORS?elapsed:previous.elapsed+(elapsed-previous.elapsed)*fraction
   const duration=Math.max(0,at-lastTime),sector=(n-1)%SECTORS+1,lap=Math.ceil(n/SECTORS)
   const old=bestSectors[sector-1]
   const split={lap,sector,duration,elapsed:at,delta:old===null?null:duration-old}
   splits.push(split);events.push(split);lastTime=at
   if(old===null||duration<old)bestSectors[sector-1]=duration
   if(sector===SECTORS){
    const parts=splits.slice(-SECTORS),time=parts.reduce((sum,p)=>sum+p.duration,0)
    const lapResult={lap,time,sectors:parts.map(p=>p.duration),delta:bestLap===null?null:time-bestLap}
    completed.push(lapResult)
    if(bestLap===null||time<bestLap)bestLap=time
   }
  }
  previous={d:s.d,elapsed}
  return events
 }
 return {update,get last(){return splits.at(-1)??null},get lap(){return Math.min(laps,1+Math.floor(splits.length/SECTORS))},get sector(){return splits.length===laps*SECTORS?SECTORS:splits.length%SECTORS+1},get done(){return splits.length===laps*SECTORS},get bestLap(){return bestLap},get results(){return completed.slice()}}
}
