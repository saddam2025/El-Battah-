import React from 'react';
import {STOPS} from './JourneyPath';
import {content,arabicNumber} from '../data/content';

function BlossomLayer({base,name,styleName}) {
  return <picture className={styleName}>
    <source media="(min-width: 701px)" data-scene-srcset={base+name+'.webp'}/>
    <img src={base+name+'-mobile.webp'} alt="" draggable="false"
      onError={event=>{event.currentTarget.style.visibility='hidden';}}/>
  </picture>;
}
function BlossomTreeArt({index}) {
  const base=content.paths.blossoms[index];
  return <div className="blossom-art" aria-hidden="true">
    <BlossomLayer base={base} name="canopy-back" styleName="blossom-back"/>
    <BlossomLayer base={base} name="wood" styleName="blossom-wood"/>
    <i className="blossom-glow"/>
    <BlossomLayer base={base} name="canopy-middle" styleName="blossom-middle"/>
    <BlossomLayer base={base} name="canopy-front" styleName="blossom-front"/>
    <BlossomLayer base={base} name="petals" styleName="blossom-petals"/>
  </div>;
}
export function InteractiveTree({index,completed,active,onSelect}) {
  const stop=STOPS[index];
  return <div className={'interactive-tree has-blossoms'+(active?' is-active':'')+(completed?' is-complete':'')}
    data-stop={index} style={{'--tree-delay':(-index*1.4)+'s'}}>
    <div className="tree-pool" aria-hidden="true"/>
    <button className="tree-button" onClick={()=>onSelect(index)}
      aria-label={stop.label+'، '+(completed?content.ui.treeDone:content.ui.treeVisit)}>
      <BlossomTreeArt index={index}/>
      <span className="tree-name">{arabicNumber(index+1)} · {stop.label}{completed?' ✓':''}</span>
    </button>
  </div>;
}
