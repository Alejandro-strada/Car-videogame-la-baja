// Speeds at the limiter, expressed as a fraction of the tuned final drive.
// Fifth has headroom for a descent or an overtake with boost.
const ratios=[0,.263,.464,.656,.854,1.14]
const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x))
export const driveline=()=>({
 gear:1,shift:0,rpm:.13,spin:0,limiter:false,boosting:false,draft:0,launch:0
})
export const fluids=()=>({boost:1,tyreWear:0,brakeHeat:0})

export function shiftGear(s,c,delta){
 const next=s.gear+delta
 if(s.shift>0||s.v<-.1||next<1||next>5||Math.abs(delta)!==1)return false
 if(delta<0&&s.v>c.max*ratios[next]*.985)return false
 s.gear=next;s.shift=c.manual?.134:.183
 return true
}
export function revStart(s,gas,h){
 s.rpm+=(.13+gas*.81-s.rpm)*(1-Math.exp(-h*6.5))
 // Revving into the green band sets up a clean clutch release.
 s.launch=clamp(1-Math.abs(s.rpm-.706)*4.75)*gas
}
export function slipstream(s,bots,L){
 if(s.v<13||Math.abs(s.yaw)>.38)return 0
 let draft=0
 for(const car of bots){
  if(car.done||car.v<12)continue
  const dz=((car.d-s.d)%L+L)%L
  if(dz<4||dz>32)continue
  const wake=Math.abs(car.r-s.r)/(1.72+dz*.027)
  draft=Math.max(draft,(1-clamp(wake))*clamp((32-dz)/24))
 }
 return draft
}
// Columns are dirt, compact snow and paved roads. Mixed tyres are neutral.
const rubber=[[1,1,1],[1.115,.92,.895],[.877,1.216,.82],[.852,.742,1.095]]
export function tyreGrip(s,t,c,wet){
 const compound=c.compound??0,surface=t.id===3?1:t.id===5?2:0
 const rainLoss=compound===3?.156:compound===1?-.043:0
 const wear=1-.225*clamp((s.tyreWear-.25)/.75)**1.52
 return rubber[compound][surface]*(1-rainLoss*wet)*wear
}
export function power(s,c,input,speed,grip,wet,h){
 const {gas,brake,hand}=input
 const contact=s.load>.05
 s.shift=Math.max(0,s.shift-h)
 if(!c.manual&&!s.shift){
  if(speed>ratios[s.gear]*c.max*.91)shiftGear(s,c,1)
  else if(speed<ratios[s.gear-1]*c.max*.739)shiftGear(s,c,-1)
 }
 const ratio=speed/(ratios[s.gear]*c.max)
 s.limiter=ratio>=1&&gas>0
 const lock=(c.lock??5)-5
 const tc=c.tc!==false
 const acceleration=c.acc*(1-(speed/c.max)**1.65)
 const traction=11.7*grip*s.load*(1+lock*.019)
 const overheating=clamp((s.brakeHeat-.73)*3.7)
 const braking=(c.braking??1)*(1-.312*overheating)
 const brakingNow=contact&&s.v>2&&brake&&!gas?brake:0
 const load=clamp(speed/30)
 s.brakeHeat=clamp(s.brakeHeat+h*(brakingNow*load*.179-(.044+wet*.034+load*.018)*s.brakeHeat))
 const request=input.boost&&gas&&!brake&&!hand&&s.v>5&&!s.off&&contact&&!s.limiter
 s.boosting=!!(request&&s.boost>.001&&!s.shift)
 s.boost=clamp(s.boost+h*(s.boosting?-.217:brakingNow*load*.136+s.draft*.036))
 const boost=s.boosting?4.7:0
 const loss=1-.225*s.damage-.091*s.dentFront
 const lowRPM=c.manual&&s.gear>1?clamp(.28+ratio*1.45,.28,1):1
 const torque=(acceleration*lowRPM*loss+boost+1.86*s.launch+.79*s.draft)*(s.shift>0?.19:1)
 const demand=gas*(s.v<0?12:s.limiter?-1.35:torque)
 const excess=clamp((demand-traction+.67)/6)
 const spin=contact&&s.v>=0?(tc?.035:c.truck?.48:1)*excess:0
 s.spin+=(spin-s.spin)*(1-Math.exp(-h*8))
 s.launch=Math.max(0,s.launch-h*1.22)
 const rpm=contact?.133+.876*ratio+s.spin*.33+.035*gas:.21+gas*.8
 s.rpm+=(clamp(rpm,.13,1)-(s.shift>0?.073:0)-s.rpm)*(1-Math.exp(-h*17))
 const drive=demand-brake*(s.v>0?10.5*braking:5)
 const longitudinal=clamp(drive,-11.7*grip*s.load*.83*braking,traction*(1-s.spin*.23))
 const usage=longitudinal/Math.max(.01,traction*(longitudinal<0?1.23:1.68))
 const cornering=Math.sqrt(Math.max(.21,1-usage*usage))*(1-s.spin*.228)
 if(contact){
  const scrub=Math.abs(s.slip)*4.6+Number(hand)*1.87+s.spin*1.82+Number(s.off)*.31
  const rate=[.000036,.000043,.000048,.000051][c.compound??0]
  s.tyreWear=clamp(s.tyreWear+h*speed*rate*(1+scrub+brakingNow*.36))
 }
 return {longitudinal,cornering}
}
