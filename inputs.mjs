export function gamepad(pad){
 const axis=pad?.axes[0]||0
 const value=n=>pad?.buttons[n]?.value||0
 const steer=Math.abs(axis)<.13?0:Math.sign(axis)*(Math.abs(axis)-.13)/.87
 return {turn:steer||value(15)-value(14),gas:value(7),brake:value(6),hand:value(0)>.4,back:value(4)>.4,boost:value(5)>.4}
}
export function controls(action){
 const touch=document.getElementById('touch')
 const pressed=new Map()
 let prev=[],wheel=0,activePad
 const buttons=[...touch.querySelectorAll('button')]
 function highlight(){
  const held=new Set(pressed.values())
  for(const btn of buttons)btn.classList.toggle('held',held.has(btn.dataset.control))
 }
 function clear(){pressed.clear();highlight();wheel=0;document.getElementById('wheel').style.rotate='0deg'}
 function steer(e){
  const box=e.currentTarget.getBoundingClientRect()
  wheel=Math.max(-1,Math.min(1,(e.clientX-box.left-box.width/2)*2/box.width))
  document.getElementById('wheel').style.rotate=(wheel*80)+'deg'
 }
 for(const button of buttons){
  const key=button.dataset.control
  button.onpointerdown=e=>{
   e.preventDefault();button.setPointerCapture(e.pointerId);pressed.set(e.pointerId,key);highlight()
   if(key==='wheel')steer(e)
   if(['camera','reset','lower','higher'].includes(key))action(key)
  }
  button.onpointermove=e=>{
   if(!pressed.has(e.pointerId))return
   if(key==='wheel')return steer(e)
   if(!button.closest('.steering,.pedals'))return
   const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('button')
   const next=hit&&hit.parentElement===button.parentElement?hit.dataset.control:null
   if(next!==pressed.get(e.pointerId)){pressed.set(e.pointerId,next);highlight()}
  }
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
   if(pressed.get(e.pointerId)==='wheel')wheel=0
   pressed.delete(e.pointerId);highlight()
   if(!wheel)document.getElementById('wheel').style.rotate='0deg'
  }
 }
 function poll(){
  let p;try{p=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.mapping==='standard')}catch{p=null}
  activePad=p
  const input=gamepad(p)
  for(const [n,k] of [[9,'pause'],[8,'service'],[3,'camera'],[2,'reset'],[0,'ok'],[1,'cancel'],[12,'up'],[13,'down'],[14,'left'],[15,'right']]){
   const active=!!p?.buttons[n]?.pressed
   if(active&&!prev[n])action(k)
   prev[n]=active
  }
  const down=k=>[...pressed.values()].includes(k)
  return {turn:wheel||Number(down('right'))-Number(down('left'))||input.turn,
   boost:down('boost')||input.boost,gas:down('gas')||down('boost')?1:input.gas,brake:down('brake')?1:input.brake,hand:down('hand')||input.hand,back:down('back')||input.back}
 }
 function impact(strength){
  if(!activePad?.vibrationActuator?.playEffect||strength<.115)return
  try{
   activePad.vibrationActuator.playEffect('dual-rumble',{
    duration:Math.round(90+strength*183),strongMagnitude:strength,weakMagnitude:strength*.61
   })?.catch(()=>{})
  }catch{}
 }
 return {poll,clear,impact}
}
