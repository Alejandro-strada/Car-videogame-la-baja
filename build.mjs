import fs from 'node:fs'
import {build} from 'esbuild'
const read=p=>fs.readFileSync(p,'utf8'),url=(p,m='font/woff2')=>'data:'+m+';base64,'+fs.readFileSync(p).toString('base64')
let html=read('plantilla.html').replaceAll('DATA_LOGO_ICON',url('escudo.svg','image/svg+xml')).replace('DATA_COVER',url('cover.webp','image/webp'))
let licenses=read('node_modules/three/LICENSE')
for(let [name,face,w] of [['RACE','barlow-condensed',800],['BODY','barlow',700],['LOGO','teko',700]]){
 const base='node_modules/@fontsource/'+face
 html=html.replace('DATA_'+name,url(base+'/files/'+face+'-latin-'+w+'-normal.woff2'))
 licenses+='\n'+read(base+'/LICENSE')
}
const js=(await build({entryPoints:['game.js'],loader:{'.webp':'dataurl','.hdr':'binary'},bundle:true,minify:true,write:false,target:'es2020',legalComments:'inline'})).outputFiles[0].text
html=html.replace('/*GAME*/',()=>js.replace(/<\/script/gi,'<\\/script'))+'\n<!--\n'+licenses.replaceAll('--','—')+'\n-->'
fs.writeFileSync('index.html',html)
