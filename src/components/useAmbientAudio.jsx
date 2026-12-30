import React,{useCallback,useEffect,useRef,useState} from 'react';
import {content} from '../data/content';

export function useAmbientAudio() {
  const audio=useRef(null),resumeAfterReturn=useRef(false),voice=useRef(false);
  const [muted,setMuted]=useState(false);

  useEffect(()=>{
    const el=audio.current;
    if(!el) return;
    function pauseOnLeave() {
      if(!el.paused) resumeAfterReturn.current=true;
      el.pause();
    }
    function resumeOnReturn() {
      if(document.hidden || !document.hasFocus() || !resumeAfterReturn.current) return;
      resumeAfterReturn.current=false;
      void el.play().catch(()=>{});
    }
    function visibilityChanged() {
      if(document.hidden) pauseOnLeave();
      else resumeOnReturn();
    }
    document.addEventListener('visibilitychange',visibilityChanged);
    window.addEventListener('pagehide',pauseOnLeave);
    window.addEventListener('pageshow',resumeOnReturn);
    window.addEventListener('blur',pauseOnLeave);
    window.addEventListener('focus',resumeOnReturn);
    return ()=>{
      document.removeEventListener('visibilitychange',visibilityChanged);
      window.removeEventListener('pagehide',pauseOnLeave);
      window.removeEventListener('pageshow',resumeOnReturn);
      window.removeEventListener('blur',pauseOnLeave);
      window.removeEventListener('focus',resumeOnReturn);
      el.pause();
    };
  },[]);

  function start() {
    const el=audio.current;if(!el) return;
    el.volume=.18;
    void el.play().catch(()=>{});
  }
  function toggleMute() {
    const el=audio.current;if(!el) return;
    el.muted=!el.muted;setMuted(el.muted);
    if(!el.muted && el.paused && !document.hidden) void el.play().catch(()=>{});
  }
  const onVoicePlaying=useCallback(value=>{
    // Keep the background volume unchanged while the recording plays.
    voice.current=value;
  },[]);
  function stop() {
    const el=audio.current;if(!el) return;
    resumeAfterReturn.current=false;
    el.pause();el.currentTime=0;voice.current=false;
  }
  const element=<audio ref={audio} src={content.paths.ambient} loop preload="none"/>;
  return {element,start,stop,muted,toggleMute,onVoicePlaying};
}
