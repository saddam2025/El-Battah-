import React,{forwardRef,useEffect,useImperativeHandle,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {FramePlayer} from './FramePlayer';
import {SEQUENCES} from './sequences';
import {journeyFrame,poseState,LOOK_FRAME} from './journeyClips';
import {content} from '../data/content';

export const CharacterStage=forwardRef(function CharacterStage({onAvailability,onProgress,onDepart,preview=false,overlayRef},ref) {
  const canvas=useRef(null), player=useRef(null);
  const [state,setState]=useState('idle');
  const stateRef=useRef('idle');
  function changeState(next) {
    if(stateRef.current!==next) {stateRef.current=next;setState(next);}
  }
  const [ready,setReady]=useState(false);
  const [hand,setHand]=useState(false);
  const callbacks=useRef({onAvailability,onProgress,onDepart});
  callbacks.current={onAvailability,onProgress,onDepart};
  useEffect(()=>{
    let live=true;
    const abort=new AbortController();
    const timeout=setTimeout(()=>abort.abort(),20000);
    const previewEnabled=import.meta.env.DEV && preview;
    const manifestPath=previewEnabled?content.paths.previewManifest:content.paths.characterManifest;
    fetch(manifestPath,{signal:abort.signal})
      .then(r=>{if(!r.ok) throw Error('Manifest unavailable');return r.json();})
      .then(async m=>{
        clearTimeout(timeout);
        if(!live) return;
        const validStatus=previewEnabled?m.status==='preview':m.status==='approved';
        const prefix=previewEnabled?content.paths.previewRoot:content.paths.frameRoot;
        if(!validStatus || !Array.isArray(m.frames) || m.frames.length!==238 ||
          !m.frames.every(f=>typeof f==='string' && f.startsWith(prefix)) ||
          !Number.isInteger(m.width) || !Number.isInteger(m.height) || m.width<=0 || m.height<=0 ||
          (!previewEnabled && (!m.crop || ![m.crop.x,m.crop.y,m.crop.width,m.crop.height].every(Number.isInteger) ||
            m.crop.x<0 || m.crop.y<0 || m.crop.width<=0 || m.crop.height<=0 ||
            m.crop.x+m.crop.width>m.width || m.crop.y+m.crop.height>m.height)))
          throw Error('Approved frames unavailable');
        player.current=new FramePlayer(canvas.current,m,()=>{
          if(!live) return;
          player.current?.destroy();player.current=null;
          setReady(false);setHand(false);callbacks.current.onAvailability(false);
        });
        player.current.pinInvitation=true;
        const startup=[1,2,3,...Array.from({length:23},(_,i)=>34+i)];
        callbacks.current.onProgress?.(1,startup.length+1);
        await player.current.prime(startup,(done,total)=>callbacks.current.onProgress?.(done+1,total+1));
        if(!live || !player.current) return;
        player.current.play(SEQUENCES.idle);
        setReady(true);callbacks.current.onAvailability(true);
      }).catch(()=>{if(live) {player.current?.destroy();player.current=null;callbacks.current.onAvailability(false);}});
    return ()=>{live=false;clearTimeout(timeout);abort.abort();player.current?.destroy();player.current=null;};
  },[preview]);
  useImperativeHandle(ref,()=>({
    invite() {
      const p=player.current;if(!p) return;
      changeState('invitation');
      p.preload(SEQUENCES.turning);
      p.play([34,56],{onComplete:()=>{p.pinInvitation=false;setHand(true);}});
    },
    syncTravel(index,progress) {
      const p=player.current;if(!p || index<0 || index>3) return;
      p.pause();
      const frame=journeyFrame(index,progress);
      if(p.frame!==frame) p.seek(frame,frame<=238?[frame,238]:null);
      changeState(poseState(frame));
    },
    hold(index) {
      const p=player.current;if(!p) return;
      p.pause();p.seek(LOOK_FRAME);p.preload([203,238]);changeState('pausedAtTree');
    },
    reset() {
      player.current?.pause();player.current?.seek(1,SEQUENCES.idle);
      changeState('idle');setHand(false);
    },
    pause(){player.current?.pause();},
    resume(){player.current?.resume();}
  }),[]);
  return <>
    <div className={'character-stage'+(ready?' is-ready':'')+(preview?' is-preview':'')} aria-hidden={!ready} data-state={state}>
      <div className="character-shadow"/>
      <canvas ref={canvas} role="img" aria-label={content.ui.catAlt}/>
    </div>
    {ready && hand && overlayRef?.current && createPortal(<button className="touch-hint" onClick={()=>{
      setHand(false);changeState('turning');
      const p=player.current;
      p?.preload([86,202]);
      p?.play(SEQUENCES.turning,{onComplete:()=>{changeState('walking');callbacks.current.onDepart();}});
    }}>{content.ui.touchHint}</button>,overlayRef.current)}
  </>;
});
