import React from 'react';

const rand = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function Snowfall() {
  return <div className="snowfall-world" aria-hidden="true">
    {[{n:34,size:[1,2],duration:24},{n:32,size:[2,3.5],duration:16},{n:18,size:[3,5],duration:10}].map((layer, depth) =>
      <div className={'snow-plane snow-plane-' + depth} key={depth}>
        {Array.from({length:layer.n}, (_,i) => {
          const seed = i + depth * 100 + 1;
          const size = layer.size[0] + rand(seed) * (layer.size[1]-layer.size[0]);
          const duration = layer.duration * (0.8 + rand(seed+3)*0.45);
          return <i key={i} style={{'--x': (rand(seed+8)*100)+'%', '--size':size+'px',
            '--duration':duration+'s','--delay':(-rand(seed+12)*duration)+'s',
            '--drift':(20+rand(seed+22)*(depth+1)*24)+'px', '--alpha':0.27+rand(seed+6)*0.55}}/>;
        })}
      </div>)}
  </div>;
}

export function StarField() {
  return <div className="world-stars" aria-hidden="true">{Array.from({length:95},(_,i) =>
    <i key={i} style={{left:rand(i+1)*100+'%',top:rand(i+400)*48+'%',
      '--size':(1+rand(i+80)*2)+'px','--duration':(4+rand(i+25)*7)+'s',
      '--delay':(-rand(i+70)*10)+'s','--alpha':0.3+rand(i+18)*0.65}}/>
  )}</div>;
}

export function Moon() {
  return <div className="world-moon" aria-hidden="true"><div className="moon-halo"/>
    <svg viewBox="0 0 100 100"><defs><radialGradient id="moonShade"><stop stopColor="#fff"/><stop offset="1" stopColor="#c7d9ee"/></radialGradient></defs>
      <circle cx="50" cy="50" r="46" fill="url(#moonShade)"/>
      <g fill="#9db4d0" opacity=".22"><ellipse cx="32" cy="33" rx="10" ry="7"/><circle cx="64" cy="62" r="12"/><circle cx="39" cy="69" r="5"/></g>
    </svg></div>;
}

export function FogLayer() {
  return <div className="world-fog" aria-hidden="true"><i/><i/></div>;
}

export function FloatingParticles() {
  return <div className="floating-lights" aria-hidden="true">{Array.from({length:15},(_,i) =>
    <i key={i} style={{left:rand(i+600)*100+'%',top:43+rand(i+800)*37+'%',
      '--duration':(12+rand(i+900)*12)+'s','--delay':(-rand(i+1000)*20)+'s'}}/>
  )}</div>;
}
