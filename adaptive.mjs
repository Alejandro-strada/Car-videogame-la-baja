// Resolution changes more readily than geometry and reflection quality.
// Wait through warm-up and isolated stalls, and require sustained recovery.
export const profiles=[
 {ratio:.85,budget:600000,detail:0},
 {ratio:1.1,budget:850000,detail:1},
 {ratio:1.35,budget:1100000,detail:1},
 {ratio:1.6,budget:1400000,detail:2},
 {ratio:1.9,budget:1750000,detail:2},
 {ratio:2.15,budget:2050000,detail:2}
]
export function adaptive(){
 let index=3,elapsed=0,count=0,good=0,warmup=1,cooldown=0
 function reset(){elapsed=count=good=0;warmup=1}
 function sample(dt){
  if(!(dt>0))return false
  dt=Math.min(dt,.1)
  if(warmup>0){warmup-=dt;return false}
  elapsed+=dt;count++
  if(elapsed<1.25)return false
  const fps=count/elapsed,previous=index
  elapsed=count=0
  good=fps>55?good+1:0
  if(cooldown>0)cooldown--
  if(fps<46){
   index=Math.max(0,index-(fps<31?2:1))
   cooldown=6
  }
  else if(!cooldown&&good>=3){index=Math.min(profiles.length-1,index+1);good=0}
  return previous!==index
 }
 return {sample,reset,get current(){return profiles[index]}}
}
