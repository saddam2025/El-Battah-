import React,{forwardRef,useEffect,useImperativeHandle,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {VideoPlayer} from './VideoPlayer';
import {SEQUENCES} from './sequences';
import {journeyClips,poseState,LOOK_FRAME} from './journeyClips';
import {locateTime,timelineLength,frameForTime} from './videoTimeline';
import {content} from '../data/content';

export const CharacterStage=forwardRef(function CharacterStage({onAvailability,onProgress,onDepart,overlayRef},ref) {
  const canvas=useRef(null),video=useRef(null),player=useRef(null);
  const mobile=useRef(typeof window!=='undefined' && window.innerWidth<=700).current;
  const [ready,setReady]=useState(false),[visual,setVisual]=useState(false);
  const [state,setState]=useState('idle'),[hand,setHand]=useState(false);
  const stateRef=useRef('idle');
  const changeState=next=>{if(stateRef.current!==next) {stateRef.current=next;setState(next);}};
  const callbacks=useRef({onAvailability,onProgress,onDepart});
  callbacks.current={onAvailability,onProgress,onDepart};
  useEffect(()=>{
    let live=true;
    const abort=new AbortController();
    const still=new Image();
    const timeout=setTimeout(()=>abort.abort(),12000);
    try {player.current=new VideoPlayer(video.current,canvas.current,v=>{if(live) setVisual(v);});}
    catch { /* Still image remains visible. */ }
    callbacks.current.onProgress?.(0,2);
    const stillReady=new Promise((resolve,reject)=>{
      abort.signal.addEventListener('abort',()=>reject(Error('Loading timed out')),{once:true});
      still.onload=()=>{callbacks.current.onProgress?.(1,2);resolve();};
      still.onerror=()=>reject(Error('Still unavailable'));
    });
    still.src=content.paths.characterStill;
    const manifestReady=fetch(content.paths.characterManifest,{signal:abort.signal}).then(r=>{
      if(!r.ok) throw Error('Manifest unavailable');return r.json();
    }).then(m=>{
      if(m.status!=='approved' || m.video!==content.paths.characterVideo || m.mobileVideo!==content.paths.characterVideoMobile ||
        m.still!==content.paths.characterStill || m.frameCount!==238) throw Error('Invalid manifest');
    });
    Promise.all([stillReady,manifestReady]).then(()=>{
      if(live) {callbacks.current.onProgress?.(2,2);setReady(true);callbacks.current.onAvailability(true);}
    }).catch(()=>{if(live) callbacks.current.onAvailability(false);}).finally(()=>clearTimeout(timeout));
    return ()=>{
      live=false;clearTimeout(timeout);abort.abort();still.onload=still.onerror=null;
      player.current?.destroy();player.current=null;
    };
  },[]);
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  useImperativeHandle(ref,()=>({
    unlock(){if(!reduced()) player.current?.unlock({shortIdle:mobile});},
    invite() {
      changeState('invitation');
      const complete=()=>setHand(true);
      if(reduced() || !player.current) complete();
      else player.current.run([[34,56]],{onComplete:complete});
    },
    travel(index,onProgress,onComplete) {
      const clips=journeyClips(index);
      if(reduced() || !player.current) {onProgress(1);onComplete();return;}
      player.current.run(clips,{
        onProgress:p=>{
          const location=locateTime(clips,p*timelineLength(clips));
          const [first,last]=clips[location.index];
          // State changes only at pose boundaries, never on every video frame.
          changeState(poseState(frameForTime(location.time,first,last)));
          onProgress(p);
        },onComplete
      });
    },
    hold(){player.current?.hold(LOOK_FRAME);changeState('pausedAtTree');},
    reset(){player.current?.hold(1);changeState('idle');setHand(false);},
    pause(){player.current?.cancel();},
    resume(){}
  }),[]);
  function touch() {
    setHand(false);changeState('turning');
    const complete=()=>{changeState('walking');callbacks.current.onDepart();};
    if(reduced() || !player.current) complete();
    else player.current.run([SEQUENCES.turning],{onComplete:complete});
  }
  return <>
    <div className={'character-stage'+(ready?' is-ready':'')} aria-hidden={!ready} data-state={state}>
      <div className="character-shadow"/>
      <img className={'character-still'+(visual?' is-hidden':'')} src={content.paths.characterStill} alt=""/>
      <canvas ref={canvas} width={mobile?360:552} height={mobile?390:598} className={'character-video-canvas'+(visual?' is-visible':'')}
        role="img" aria-label={content.ui.catAlt}/>
    </div>
    <video ref={video} className="character-source-video" src={mobile?content.paths.characterVideoMobile:content.paths.characterVideo}
      muted playsInline preload="metadata" disablePictureInPicture aria-hidden="true"/>
    {ready && hand && overlayRef?.current && createPortal(
      <button className="touch-hint" onClick={touch}>{content.ui.touchHint}</button>,overlayRef.current)}
  </>;
});
