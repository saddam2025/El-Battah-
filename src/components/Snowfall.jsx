import React from 'react';
const flakes = Array.from({length:65},(_,i)=>({left:`${(i*37.71)%100}%`, '--delay':`-${(i*1.73)%18}s`, '--duration':`${9+i%13}s`, '--size':`${2+i%4}px`, opacity:.25+(i%6)/12}));
export default function Snowfall(){return <div className="snowfall" aria-hidden="true">{flakes.map((s,i)=><i key={i} style={s}/>)}</div>}