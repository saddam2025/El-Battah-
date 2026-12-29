import React from 'react';
import {content} from '../data/content';

// The supplied image is a first-person view, fixed to the viewport.
export function ScooterView({moving,onReady,onError}) {
  return <div className={'scooter-view'+(moving?' is-riding':'')} aria-hidden="true">
    <div className="ride-streaks">
      {Array.from({length:8},(_,i)=><i key={i} style={{'--streak':i}}/>)}
    </div>
    <div className="scooter-art">
      <img src={content.paths.scooter} alt="" draggable="false" onLoad={onReady} onError={onError}/>
    </div>
  </div>;
}
