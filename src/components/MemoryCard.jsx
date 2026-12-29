import React,{useLayoutEffect,useRef,useState} from 'react';
import {content} from '../data/content';
import {AudioCard} from './AudioCard';

function Photo({path,alt}) {
  const [failed,setFailed]=useState(false);
  return failed || !path?<div className="media-placeholder">{content.ui.photoPlaceholder}</div>
    : <img className="memory-photo" src={path} alt={alt} onError={()=>setFailed(true)}/>;
}

export function MemoryCard({index,onFinished,onVoicePlaying}) {
  const dialog=useRef(null),timer=useRef(0),closing=useRef(false);
  const [entered,setEntered]=useState(false),[leaving,setLeaving]=useState(false);
  const tree=content.trees[index],ui=content.ui;
  const title=tree.title || [ui.letterTitle,ui.memoryTitle,ui.wishTitle,ui.finalTitle][index];
  useLayoutEffect(()=>{
    const el=dialog.current;
    el.showModal();
    const raf=requestAnimationFrame(()=>setEntered(true));
    return ()=>{cancelAnimationFrame(raf);clearTimeout(timer.current);el.close();};
  },[]);
  function close() {
    if(closing.current) return;
    closing.current=true;setLeaving(true);
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timer.current=window.setTimeout(()=>{dialog.current?.close();onFinished(index);},reduced?0:380);
  }
  return <dialog className="memory-dialog" ref={dialog} dir="rtl" data-entered={entered} data-leaving={leaving}
    aria-labelledby="memory-title" onCancel={e=>{e.preventDefault();close();}}>
    <article className="memory-content">
      <div className="card-tree-name">{tree.label}</div>
      <h2 id="memory-title">{title}</h2>
      {index===0 && <p>{tree.text || ui.letterPlaceholder}</p>}
      {index===1 && <><Photo path={content.paths.memoryPhoto} alt={ui.memoryAlt}/><p>{tree.caption || ui.captionPlaceholder}</p></>}
      {index===2 && <p>{tree.text || ui.wishPlaceholder}</p>}
      {index===3 && <>
        <Photo path={content.paths.finalPhoto} alt={ui.finalAlt}/>
        <h3>{content.finalHeading || ui.headingPlaceholder}</h3>
        <p>{tree.text || ui.finalPlaceholder}</p>
        <AudioCard onVoicePlaying={onVoicePlaying}/>
      </>}
      <button type="button" autoFocus onClick={close}>{index===3?ui.cardCloseFinal:ui.cardClose}</button>
    </article>
  </dialog>;
}
