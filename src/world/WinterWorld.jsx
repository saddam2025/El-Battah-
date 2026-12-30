import React, {useLayoutEffect, useRef, useState} from 'react';
import {CameraController} from './CameraController';
import {Snowfall,StarField,Moon,FogLayer,FloatingParticles} from './Atmosphere';
import {DepthScenery,SnowPath} from './DepthScenery';
import {STOPS,stopPosition,footLine} from './JourneyPath';
import {ScooterView} from './ScooterView';
import {MemoryCard} from '../components/MemoryCard';
import {AppleEmojiText} from '../components/AppleEmojiText';
import {useAmbientAudio} from '../components/useAmbientAudio';
import {content} from '../data/content';
import {downloadVoice} from '../data/voiceDownload';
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
  const root=useRef(null),camera=useRef(null);
  const countdownTimer=useRef(0);
  const {width,height}=useWorldSize(root);
  const audio=useAmbientAudio(),ui=content.ui;
  const [ready,setReady]=useState(null),[begun,setBegun]=useState(false);
  const [attempt,setAttempt]=useState(0),[progress,setProgress]=useState([0,1]);
  const [started,setStarted]=useState(false);
  const [completed,setCompleted]=useState([]),[active,setActive]=useState(null);
  const [moving,setMoving]=useState(false),[arrived,setArrived]=useState(null);
  const [ended,setEnded]=useState(false);
  const [countdown,setCountdown]=useState(0);
  const foot=footLine(height,width<=700);
  const next=nextStop(completed,STOPS.length);

  function startTravel(index) {
    camera.current?.goToStop(index);
  }
  useLayoutEffect(()=>()=>window.clearTimeout(countdownTimer.current),[]);
  function arrive(index) {
    setArrived(index);setActive(null);
  }
  function select(index) {
    if(!canOpenStop(index,{begun,started,moving,active,ended,arrived,next})) return;
    setActive(index);
  }
  function action() {
    if(!begun || !ready || moving || active!==null || ended) return;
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
    window.clearTimeout(countdownTimer.current);
    camera.current?.reset();
    audio.onVoicePlaying(false);audio.stop();
    setCompleted([]);setActive(null);setArrived(null);setStarted(false);
    setEnded(false);setBegun(false);
  }
  function beginJourney() {
    audio.start();
    void downloadVoice(content.paths.voice);
    setBegun(true);
    setStarted(false);
    setCountdown(3);
    let remaining=3;
    const tick=()=>{
      remaining-=1;
      if(remaining<=0) {
        setCountdown(0);
        setStarted(true);
        startTravel(0);
      } else {
        setCountdown(remaining);
        countdownTimer.current=window.setTimeout(tick,1000);
      }
    };
    countdownTimer.current=window.setTimeout(tick,1000);
  }
  return <main ref={root} className="winter-world" dir="rtl" style={{'--foot-y':(foot*100)+'%'}}>
    {audio.element}
    <div className="world-sky" aria-hidden="true"/>
    <StarField/><Moon/>
    <div className="depth-mountains"><Mountains/></div>
    <SnowPath/>
    <CameraController ref={camera} width={width} height={height} onArrival={arrive}
      onTravel={value=>{setMoving(value);if(value){setArrived(null);setActive(null);}}}>
      <DepthScenery completed={completed} active={active} onSelect={select} mobile={width<=700}/>
    </CameraController>
    <ScooterView key={attempt} moving={moving} onReady={()=>{setProgress([1,1]);setReady(true);}}
      onError={()=>setReady(false)}/>
    <div className="ambient-light" aria-hidden="true"/>
    <FogLayer/><FloatingParticles/><Snowfall/>
    {begun && <button type="button" className="sound-toggle" onClick={audio.toggleMute} aria-pressed={audio.muted}
      title={audio.needsPlay ? ui.unmute : audio.muted ? ui.unmute : ui.mute} aria-busy={audio.loading}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/>{audio.muted&&<path className="sound-slash" d="m4 4 16 16"/>}</svg>
      {audio.needsPlay&&<span className="sound-retry" aria-hidden="true">!</span>}
      <span className="sr-only">{audio.needsPlay||audio.muted?ui.unmute:ui.mute}</span>
    </button>}
    {active!==null && <MemoryCard key={active} index={active} onFinished={finishCard} onVoicePlaying={audio.onVoicePlaying}/>}
    {ready!==true && <div className="story-screen asset-loading" role="status">
      <section className="story-panel">
        <h1>{ready===false?ui.unavailable:ui.loadingWorld}</h1>
        {ready===false?<button type="button" onClick={()=>{
          camera.current?.reset();audio.stop();
          setBegun(false);setStarted(false);setCompleted([]);setActive(null);
          setArrived(null);setEnded(false);setReady(null);setProgress([0,1]);setAttempt(n=>n+1);
        }}>{ui.retry}</button>:<>
          <progress value={progress[0]} max={progress[1]}/>
          <p>{Math.round(progress[0]/progress[1]*100)}%</p>
        </>}
      </section>
    </div>}
    {!begun && <div className="story-screen">
      <section className="story-panel" inert={ready!==true}>
        <p><AppleEmojiText text={ui.welcomeText}/></p>
        <button type="button" onClick={beginJourney}>{ui.start}</button>
      </section>
    </div>}
    {begun && countdown>0 && <div className="story-screen journey-countdown" role="status" aria-live="assertive">
      <section className="story-panel"><p>{ui.countdownText}</p><strong>{countdown}</strong></section>
    </div>}
    {ended && <div className="story-screen">
      <section className="story-panel">
        <button type="button" onClick={replay} aria-label={ui.replay}>↺</button>
      </section>
    </div>}
  </main>;
}
