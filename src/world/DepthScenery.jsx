import React from 'react';
import {SCENE_OBJECTS} from './sceneObjects';
import {InteractiveTree} from './Trees';
import {VintageLamp} from './ParkDetails';
import {content} from '../data/content';

const random=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};

// Stable world coordinates. Sorting by depth remains valid as the camera advances.
const marks=Array.from({length:180},(_,i)=>({
  id:i,depth:.65+random(i+201)*31,
  side:(random(i+712)-.5)*2.4,
  size:.55+random(i+320)*.9
}));

export function SnowPath() {
  return <div className="perspective-ground" aria-hidden="true">
    <svg viewBox="0 0 1000 1000" preserveAspectRatio="none">
      <defs>
        <linearGradient id="snowDepth" x2="0" y2="1">
          <stop stopColor="#8ba6c0"/><stop offset=".42" stopColor="#adc1d7"/><stop offset="1" stopColor="#c5d5e5"/>
        </linearGradient>
        <linearGradient id="pathDepth" x2="0" y2="1">
          <stop stopColor="#b7cadd"/><stop offset=".45" stopColor="#c5d6e7"/><stop offset="1" stopColor="#d8e4ef"/>
        </linearGradient>
      </defs>
      <path d="M0 420 Q130 407 260 421 T500 420 T760 418 T1000 420 V1000 H0Z" fill="url(#snowDepth)"/>
      <path d="M500 420 C485 496 370 722 120 1000 H880 C630 722 515 496 500 420Z" fill="url(#pathDepth)"/>
      <path d="M500 420 C485 496 370 722 120 1000 M500 420 C515 496 630 722 880 1000"
        fill="none" stroke="#e2edf6" strokeWidth="2" opacity=".35"/>
    </svg>
  </div>;
}

export function DepthScenery({completed,active,onSelect,children,mobile=false}) {
  const scene=mobile?SCENE_OBJECTS.filter(o=>o.kind!=='forest' || Number(o.id.split('-')[1])%3===0):SCENE_OBJECTS;
  const groundMarks=marks.filter(m=>m.id<(mobile?36:100));
  return <>
    <div className="depth-marks" aria-hidden="true">
      {groundMarks.map(m=><div key={m.id} className="depth-mark" data-depth-object={m.depth} data-side={m.side} data-kind="mark">
        <i style={{width:(12*m.size)+'px',opacity:.23+(m.id%4)*.07}}/>
      </div>)}
    </div>
    <div className="depth-scenery">
      {scene.map((o,order)=><div key={o.id} className={'depth-object '+(o.kind==='special'?'depth-special':'depth-'+o.kind)+(o.extra?' extra-bench':'')+(o.paired?' bench-side-lamp':'')}
        data-depth-object={o.depth} data-side={o.side} data-kind={o.treeSide?'stopBench':o.kind} data-size={o.size || 1}
        style={{zIndex:2*(order+1)}}>
        {o.kind==='special'
          ? <InteractiveTree index={o.index} completed={completed.includes(o.index)} active={active===o.index} onSelect={onSelect}/>
          : o.kind==='bench' ? <span className="stop-bench-image" aria-hidden="true">
      <i className="stop-bench-shadow"/>
              <img src={content.paths.stopBench} alt="" draggable="false" style={{transform:o.treeSide>0?'scaleX(-1)':undefined}}/>
            </span>
          : o.kind==='lamp' ? <VintageLamp phase={o.phase}/>
          : <img className="depth-forest-art" src={content.paths.forest[o.variant-1]} alt="" draggable="false"
              style={{'--sway-delay':(-o.depth*.73)+'s','--sway-duration':(6+o.size*3)+'s'}}/>}
      </div>)}
      {children && <div className="depth-cat" data-depth-cat>{children}</div>}
    </div>
  </>;
}
