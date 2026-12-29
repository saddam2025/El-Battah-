import React,{useId} from 'react';

export function SnowBench() {
  return <svg className="bench-art" viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">
    <g stroke="#26384c" strokeWidth="6" strokeLinecap="round" fill="none">
      <path d="M29 53L23 89 37 91M124 51L135 84 147 85M51 65L47 97M111 63L108 93"/>
      <path d="M32 65L36 22M119 60L119 18"/>
    </g>
    <g stroke="#432d32" strokeWidth="1.5" strokeLinejoin="round">
      <path d="M31 18L122 12 126 23 34 30Z" fill="#9b6260"/>
      <path d="M34 32L126 25 128 36 36 44Z" fill="#805052"/>
      <path d="M36 46L128 38 130 49 38 58Z" fill="#98605a"/>
      <path d="M24 59L126 49 151 61 46 73Z" fill="#ad7767"/>
      <path d="M46 73L151 61 150 68 46 80 24 66 24 59Z" fill="#6f4547"/>
    </g>
    <g fill="#d3e3ef">
      <path d="M30 17L47 14 68 15 93 11 112 12 121 10 125 14 105 17 77 18 55 21 32 21Z"/>
      <path d="M24 57L42 55 66 56 87 51 105 52 126 47 143 55 151 60 135 61 112 60 85 65 56 66 43 69Z"/>
    </g>
    <g stroke="#b78a78" strokeWidth="1" opacity=".75">
      <path d="M40 27L86 23M53 39L111 33M42 53L97 46M56 76L111 69"/>
    </g>
    <g fill="#344257"><circle cx="40" cy="25" r="2"/><circle cx="117" cy="19" r="2"/>
      <circle cx="43" cy="40" r="2"/><circle cx="120" cy="33" r="2"/></g>
  </svg>;
}

// A bench built in perspective. u runs along the seat toward the vanishing
// point, v runs from the open front to the back, and z is height above the seat.
export function TreeStopBench({treeSide=-1}) {
  const point=(u,v,z=0)=>{
    const t=.55*u, nearX=43+103*v, nearY=73+6*v;
    const x=nearX*(1-t)+16*t;
    const y=nearY*(1-t)+14*t-z*(1-t);
    return [treeSide>0?160-x:x,y];
  };
  const polygon=(points,fill,stroke='#493239',width=1.1)=>(
    <polygon points={points.map(p=>p.join(',')).join(' ')} fill={fill} stroke={stroke}
      strokeWidth={width} strokeLinejoin="round"/>
  );
  const line=(points,stroke,width)=>(
    <polyline points={points.map(p=>p.join(',')).join(' ')} fill="none" stroke={stroke}
      strokeWidth={width} strokeLinecap="round" strokeLinejoin="round"/>
  );
  const seat=(u0,u1,v0,v1,z=0)=>[
    point(u0,v0,z),point(u1,v0,z),point(u1,v1,z),point(u0,v1,z)
  ];
  const back=(u0,u1,z0,z1,v=1)=>[
    point(u0,v,z0),point(u1,v,z0),point(u1,v,z1),point(u0,v,z1)
  ];
  const leg=(u,v)=>line([point(u,v,-19),point(u,v,1)],'#293a4c',4);
  const arm=(u)=>line([
    point(u,.08,0),point(u,.08,11),point(u,.16,16),
    point(u,.86,17),point(u,1,13)
  ],'#344355',4.5);
  return <svg className="bench-art" viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">
    {leg(.94,.96)}
    {leg(.94,.08)}
    {line([point(.05,1,-15),point(.94,1,-15)],'#304254',3)}
    {line([point(.94,1,-19),point(.94,1,47)],'#293a4c',4)}
    {line([point(.04,1,-19),point(.04,1,47)],'#293a4c',4)}
    {[13,24,35].map((z,i)=><React.Fragment key={z}>
      {polygon(back(.02,.98,z,z+9),['#885457','#99615d','#a46b61'][i])}
      {polygon([point(.02,1,z+9),point(.98,1,z+9),point(.98,1.035,z+9),point(.02,1.035,z+9)],'#bc8775')}
    </React.Fragment>)}
    {polygon([
      point(.01,1,45),point(.15,1,47),point(.30,1,46),point(.48,1,48),
      point(.68,1,46),point(.84,1,47),point(.99,1,45),
      point(.98,1.045,44),point(.70,1.045,45),point(.44,1.045,44),
      point(.20,1.045,45),point(.01,1.045,43)
    ],'#d9e8f2','#b5cbdc',.8)}
    {arm(.95)}
    {polygon([point(.02,0,-3),point(.99,0,-3),point(.99,0,0),point(.02,0,0)],'#694348')}
    {[0,.25,.5,.75].map((v,i)=><React.Fragment key={v}>
      {polygon(seat(.02,.99,v+.01,v+.235),['#ae7665','#a56d61','#9a6259','#895752'][i])}
      {polygon([
        point(.04,v+.045,.7),point(.18,v+.035,1.4),point(.34,v+.055,1),
        point(.52,v+.03,1.4),point(.72,v+.055,1),point(.94,v+.04,1),
        point(.96,v+.17,1),point(.77,v+.19,1.4),point(.58,v+.16,1.3),
        point(.37,v+.20,1.1),point(.16,v+.17,1.4),point(.04,v+.19,.8)
      ],'#cfdfeb','#b9cfdf',.7)}
    </React.Fragment>)}
    {leg(.04,.08)}
    {line([point(.04,.08,-15),point(.04,.96,-15)],'#344658',3)}
    {line([point(.04,.08,-17),point(.04,.96,-2)],'#3d5062',2.5)}
    {arm(.04)}
    {line([point(.04,.12,17),point(.04,.83,18)],'#708091',1.2)}
    {line([point(.04,.08,-19),point(.04,.20,-19)],'#293a4c',3)}
    {line([point(.04,.96,-19),point(.04,1.04,-19)],'#293a4c',3)}
  </svg>;
}

export function VintageLamp({phase=0}) {
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');
  return <div className="lamp-art" aria-hidden="true" style={{'--lamp-delay':(-phase)+'s'}}>
    <i className="lamp-pool"/><i className="lamp-halo"/>
    <svg viewBox="0 0 70 220">
      <defs><linearGradient id={id+'glass'} x2="0" y2="1">
        <stop stopColor="#fff1cb"/><stop offset=".55" stopColor="#ffd292"/><stop offset="1" stopColor="#b77748"/>
      </linearGradient></defs>
      <g fill="#293849" stroke="#1f2e41" strokeWidth="2" strokeLinejoin="round">
        <path d="M22 214H48L45 204 40 200 38 72 42 65 28 65 32 72 30 200 25 204Z"/>
        <path d="M23 199H47L44 193H26ZM28 90H42L40 84H30Z"/>
        <path d="M18 26L35 11 52 26 48 31H22Z"/>
        <path d="M32 11L35 3 38 11 35 15Z"/>
        <path d="M22 29L27 61 35 67 43 61 48 29Z" fill={'url(#'+id+'glass)'}/>
        <path d="M22 29L27 61 43 61 48 29M35 30V63" fill="none"/>
        <path d="M25 60L35 70 45 60Z"/>
      </g>
      <path d="M19 25L28 19 35 18 43 20 51 25 41 24 32 23Z" fill="#c4d6e7"/>
      <path d="M34 94L33 187" stroke="#526477" strokeWidth="2" opacity=".7"/>
      <path d="M21 214Q33 208 49 214L53 218H17Z" fill="#c0d1e2"/>
    </svg>
  </div>;
}
