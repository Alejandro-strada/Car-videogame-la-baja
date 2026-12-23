// Distances are metres measured along the same spline as the car.
// The renderer and the lateral collision solver share these sections.
export const trestles={
 2:[[500,601],[2055,2165],[3492,3588]],
 4:[[374,472],[1310,1408],[2160,2248]]
}
export function bridgeAt(t,d){
 return trestles[t.id]?.some(([start,end])=>d>=start&&d<=end)
}
export const tunnel=d=>d>=107&&d<205
export const gridFace=.08
export const railFace=1.58
export const startRange=[-16.5,34.5]
export const finishArch=34
export function barrier(t,d,side){
 d=(d%t.L+t.L)%t.L
 if(d<startRange[1]||d>t.L+startRange[0])return {extra:gridFace,kind:'wall'}
 if(t.id===5)return {extra:.99,kind:'wall'}
 if(bridgeAt(t,d))return {extra:railFace,kind:'rail'}
 if(t.id===1&&side<0&&Math.cos(t.at(d).a)>=.16)return {extra:2.62,kind:'rail'}
 if(t.id===3)return {extra:1.07,kind:'snow'}
 return {extra:2.98,kind:'bank'}
}
