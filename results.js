import {icon} from './lobby.js'
import {cars} from './sim.mjs'
import {level} from './garage.mjs'

export function resultsPanel({s,ci,t,tour,results,standings,championship,position,prize,recorded,format,best,saved,faster,modal,on,lapResults=[],bestLap=null}){
 const versus=results.length>1
 const first=results[0],winner=cars[first.id]
 const owner=position!==1?'Ganó '+first.name:versus?'Tu coche ganó':'Tu coche'
 const label='<div class="winner"><small>'+owner+'</small>'+winner.name+' <strong>’'+winner.year%100+'</strong></div>'
 const earnings='+'+prize.xp+' XP · +'+prize.credits+' CR · Nivel '+level()+(prize.saved?'':' · Solo sesión')+(recorded?' · Fantasma guardado':'')
 const time=versus?results[position-1].time:first.time
 const lines=results.map(({name,time},j)=>
  `<div class="standing ${name==='Tú'?'me':''}"><span>${j+1} · ${name}</span><span>${format(time)}</span><span>${j?'+'+(time-first.time).toFixed(2):'Líder'}</span></div>`).join('')
 const points=standings.map(([name,n],j)=>
  `<div class="standing ${name==='Tú'?'me':''}"><span>${j+1} · ${name}</span><b>${n} pts</b></div>`).join('')
 const summary=[
  ['Velocidad máxima',Math.round(s.peak*3.6)+' km/h'],['En derrape',Math.floor(s.drift)+' m'],
  ['Daño',Math.round(s.damage*100)+'%'],['Desgaste de llantas',Math.round(s.tyreWear*100)+'%'],
  ['Penalización','+'+s.penalty+' s']
 ].map(([k,v])=>`<div class="line">${k}<b>${v}</b></div>`).join('')
 const tabs=[]
 if(versus)tabs.push(['Carrera',lines])
 if(tour)tabs.push(['General',points])
 const lapLines=lapResults.map(({lap,time,sectors})=>`<div class="lapRow ${Math.abs(time-bestLap)<.000001?'lapBest':''}"><div><b>Vuelta ${lap}</b><strong>${format(time)}</strong></div><div class="lapSectors">${sectors.map((v,j)=>`<span>S${j+1} <b>${format(v)}</b></span>`).join('')}</div></div>`).join('')
 tabs.push(['Vueltas',lapLines?`<p class="lapSummary">Mejor vuelta <b>${format(bestLap)}</b></p>${lapLines}`:'<p class="tip">No hay vueltas completas.</p>'])
 tabs.push(['Estadísticas',summary])
 const headline=versus?(position===1?'¡Victoria!':'Puesto '+position+'/'+results.length):'¡Meta!'
 const progress=tour?(championship?'Campeón · '+standings[0][0]:'Etapa '+(tour.stage+1)+' de 6')+' · ':''
 const next=tour&&!championship
 const tabsHTML=tabs.map(([label],i)=>`<button id="resultTab${i}" aria-pressed="false">${label}</button>`).join('')
 modal('end',headline,label+`<div class="caption">${progress}${t.name} · ${cars[ci].name}</div>
  <div class="finishTime"><h2>${format(time)}</h2><span>${faster?'Nuevo récord personal':'Récord · '+format(best)}</span></div>
  <p class="tip">${earnings}${saved?'':' · Récord disponible solo en esta sesión.'}</p>
  <div class="switch">${tabsHTML}</div>
  <div id="classification" role="region" aria-label="Detalle de resultados" tabindex="0"></div>
  <div class="finishButtons">
    ${next?'<button id="nextStage" class="go">Siguiente etapa '+icon('next')+'</button>':''}
    <button id="again" class="${next?'link':'go'}">Repetir ${next?'etapa':icon('next')}</button>
    <button id="choose" class="link">Cambiar coche o circuito</button>
  </div>`)
 function show(i){
  tabs.forEach((_,j)=>document.getElementById('resultTab'+j).setAttribute('aria-pressed',i===j))
  const details=document.getElementById('classification')
  details.innerHTML=tabs[i][1];details.scrollTop=0
 }
 tabs.forEach((_,i)=>on('resultTab'+i,()=>show(i)))
 show(championship?1:0)
}
