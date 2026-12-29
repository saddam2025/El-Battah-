import React, {useLayoutEffect, useRef, useState} from 'react';
import {CameraController} from './CameraController';
import {Snowfall,StarField,Moon,FogLayer,FloatingParticles} from './Atmosphere';
import {DepthScenery,SnowPath} from './DepthScenery';
import {STOPS,stopPosition,footLine} from './JourneyPath';
import {CharacterStage} from '../character/CharacterStage';
import {MemoryCard} from '../components/MemoryCard';
import {useAmbientAudio} from '../components/useAmbientAudio';
import {content} from '../data/content';
import {nextStop,canOpenStop} from '../data/storyFlow';

function useWorldSize(root) {
  const [size,setSize]=useState(()=>({width:window.innerWidth,height:window.innerHeight}));
  useLayoutEffect(()=>{
    const el=root.current;
    if(!el) return;
    const resize=()=>{
      const {width,height}=el.getBoundingClientRect();
      if(width && height) setSize(old=>old.width===width && old.height===height?old:{width,height});
    };
    resize();
    const observer=new ResizeObserver(resize);
    observer.observe(el);
    return ()=>observer.disconnect();
  },[root]);
  return size;
}

function Mountains() {
  return <svg className="mountain-art" viewBox="0 0 2400 300" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="mountainShade" x2="0" y2="1"><stop stopColor="#91aac6"/><stop offset="1" stopColor="#405d7e"/></linearGradient></defs>
    <path d="M0 178L110 104 170 148 280 48 355 110 420 85 530 156 660 60 740 126 845 40 930 110 1000 92 1110 166 1220 80 1310 130 1430 34 1540 120 1640 70 1750 156 1860 82 1940 118 2040 48 2150 126 2270 69 2400 158V300H0Z" fill="url(#mountainShade)"/>
    <path d="M170 148L280 48 355 110 310 94 279 76 242 111ZM740 126L845 40 930 110 873 84 846 67 804 105ZM1310 130L1430 34 1540 120 1460 80 1430 60 1380 105ZM1940 118L2040 48 2150 126 2070 90 2040 72 1995 107Z" fill="#d3e2f2" opacity=".72"/>
  </svg>;
}


export function WinterWorld() {
  const root=useRef(null),camera=useRef(null),character=useRef(null),travel=useRef(null);
  const {width,height}=useWorldSize(root);
  const audio=useAmbientAudio(),ui=content.ui;
  const [ready,setReady]=useState(null),[begun,setBegun]=useState(false);
  const [attempt,setAttempt]=useState(0),[progress,setProgress]=useState([0,27]);
  const [started,setStarted]=useState(false),[inviting,setInviting]=useState(false);
  const [completed,setCompleted]=useState([]),[active,setActive]=useState(null);
  const [moving,setMoving]=useState(false),[arrived,setArrived]=useState(null);
  const [ended,setEnded]=useState(false);
  const foot=footLine(height,width<=700);
  const next=nextStop(completed,STOPS.length);

  function startTravel(index) {
    travel.current={index,from:camera.current.getPosition(),to:stopPosition(index)};
    camera.current.goToStop(index);
  }
  function cameraUpdate(x) {
    const t=travel.current;
    if(t) {
      const p=t.to===t.from?1:(x-t.from)/(t.to-t.from);
      character.current?.syncTravel(t.index,Math.max(0,Math.min(1,p)));
    }
  }
  function depart() {setInviting(false);setStarted(true);startTravel(0);}
  function arrive(index) {
    if(travel.current) character.current?.hold(index);
    travel.current=null;setArrived(index);setActive(null);
  }
  function select(index) {
    if(!canOpenStop(index,{begun,started,moving,active,ended,arrived,next})) return;
    setActive(index);
  }
  function action() {
    if(!begun || !ready || moving || inviting || active!==null || ended) return;
    if(!started) {setInviting(true);character.current?.invite();return;}
    if(arrived===next && next>=0) select(next);
  }
  function finishCard(index) {
    if(index!==active || index!==next) return;
    audio.onVoicePlaying(false);
    setCompleted(old=>[...old,index]);setActive(null);
    if(index===STOPS.length-1) {setEnded(true);return;}
    setArrived(null);startTravel(index+1);
  }
  function replay() {
    travel.current=null;character.current?.reset();camera.current?.reset();
    audio.onVoicePlaying(false);audio.stop();
    setCompleted([]);setActive(null);setArrived(null);setStarted(false);
    setInviting(false);setEnded(false);setBegun(false);
  }
  return <main ref={root} className="winter-world" dir="rtl" style={{'--foot-y':(foot*100)+'%'}}>
    {audio.element}
    <div className="world-sky" aria-hidden="true"/>
    <StarField/><Moon/>
    <div className="depth-mountains"><Mountains/></div>
    <SnowPath/>
    <CameraController ref={camera} width={width} height={height} onUpdate={cameraUpdate} onArrival={arrive}
      onTravel={value=>{setMoving(value);if(value){setArrived(null);setActive(null);}}}>
      <DepthScenery completed={completed} active={active} onSelect={select}>
        <CharacterStage key={attempt} ref={character} overlayRef={root} onAvailability={setReady}
          onProgress={(done,total)=>setProgress([done,total])} onDepart={depart}/>
      </DepthScenery>
    </CameraController>
    <div className="ambient-light" aria-hidden="true"/>
    <FogLayer/><FloatingParticles/><Snowfall/>
    {begun && !ended && <div className="world-controls">
      <div className="world-status" role="status">{ready===false?ui.unavailable:moving?ui.travel:
        arrived!==null?ui.at+' '+STOPS[arrived].label:!started?ui.invite:ui.travel}</div>
      <button type="button" onClick={action} disabled={!ready || moving || inviting || active!==null || (started && arrived!==next)}>
        {!started?ui.invite:ui.next}
      </button>
    </div>}
    {begun && <button type="button" className="sound-toggle" onClick={audio.toggleMute} aria-pressed={audio.muted}>
      {audio.muted?ui.unmute:ui.mute}
    </button>}
    {active!==null && <MemoryCard key={active} index={active} onFinished={finishCard} onVoicePlaying={audio.onVoicePlaying}/>}
    {ready!==true && <div className="story-screen asset-loading" role="status">
      <section className="story-panel">
        <h1>{ready===false?ui.unavailable:ui.loadingWorld}</h1>
        {ready===false?<button type="button" onClick={()=>{
          travel.current=null;camera.current?.reset();audio.stop();
          setBegun(false);setStarted(false);setInviting(false);setCompleted([]);setActive(null);
          setArrived(null);setEnded(false);setReady(null);setProgress([0,27]);setAttempt(n=>n+1);
        }}>{ui.retry}</button>:<>
          <progress value={progress[0]} max={progress[1]}/>
          <p>{Math.round(progress[0]/progress[1]*100)}%</p>
        </>}
      </section>
    </div>}
    {!begun && <div className="story-screen">
      <section className="story-panel" aria-labelledby="welcome-title" inert={ready!==true}>
        <h1 id="welcome-title">{ui.welcomeTitle}</h1><p>{ui.welcomeText}</p>
        <button type="button" onClick={()=>{audio.start();setBegun(true);}}>{ui.start}</button>
      </section>
    </div>}
    {ended && <div className="story-screen">
      <section className="story-panel" aria-labelledby="ending-title">
        <h1 id="ending-title">{ui.endingTitle}</h1><p>{ui.endingText}</p>
        <button type="button" onClick={replay}>{ui.replay}</button>
      </section>
    </div>}
  </main>;
}
