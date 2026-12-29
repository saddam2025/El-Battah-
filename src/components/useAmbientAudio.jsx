import React,{useCallback,useEffect,useRef,useState} from 'react';
import {content} from '../data/content';

export function useAmbientAudio() {
  const audio=useRef(null),fade=useRef(0),voice=useRef(false);
  const [muted,setMuted]=useState(false);
  const fadeTo=useCallback(target=>{
    const el=audio.current;if(!el) return;
    cancelAnimationFrame(fade.current);
    const from=el.volume,start=performance.now();
    function step(now) {
      const t=Math.min(1,(now-start)/650);
      el.volume=Math.max(0,Math.min(1,from+(target-from)*t));
      if(t<1) fade.current=requestAnimationFrame(step);
    }
    fade.current=requestAnimationFrame(step);
  },[]);
  useEffect(()=>()=>cancelAnimationFrame(fade.current),[]);
  function start() {
    const el=audio.current;if(!el) return;
    el.volume=.18;
    void el.play().catch(()=>{});
  }
  function toggleMute() {
    const el=audio.current;if(!el) return;
    el.muted=!el.muted;setMuted(el.muted);
  }
  const onVoicePlaying=useCallback(value=>{
    voice.current=value;fadeTo(value ? .035 : .18);
  },[fadeTo]);
  function stop() {
    const el=audio.current;if(!el) return;
    cancelAnimationFrame(fade.current);el.pause();el.currentTime=0;voice.current=false;
  }
  const element=<audio ref={audio} src={content.paths.ambient} loop preload="none"/>;
  return {element,start,stop,muted,toggleMute,onVoicePlaying};
}

