import {STOPS} from './JourneyPath.js';
const random=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const forest=Array.from({length:90},(_,i)=>({
  id:'forest-'+i,depth:1+i*.39,side:(i%2?-1:1)*(.63+random(i+3)*2.15),
  size:.72+random(i+61)*.52,variant:i%3+1
})).filter(t=>!STOPS.some(s=>t.depth>s.depth-1.6 && t.depth<s.depth+.5));
const benches=[
  ...STOPS.map((s,i)=>({id:'stop-bench-'+i,depth:s.depth-.1,side:.30,treeSide:s.side})),
  ...[2.8,7.2,11.2,15.2].map((depth,i)=>({id:'extra-bench-'+i,depth,side:.48,extra:true}))
];
const lamps=[2.5,6.7,10.7,14.7,18.7].map((depth,i)=>({
  id:'lamp-'+i,depth,side:i%2?-.65:.65,phase:i*1.7
}));
export const SCENE_OBJECTS=[
  ...forest.map(t=>({...t,kind:'forest'})),
  ...benches.map(t=>({...t,kind:'bench'})),
  ...lamps.map(t=>({...t,kind:'lamp'})),
  ...STOPS.map((s,i)=>({id:'bench-lamp-'+i,depth:s.depth-.1,side:.49,phase:i*1.7,paired:true,kind:'lamp'})),
  ...STOPS.map((s,index)=>({id:s.id,depth:s.depth,side:s.side*.40,index,kind:'special'}))
].sort((a,b)=>b.depth-a.depth);
