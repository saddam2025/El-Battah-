import React,{useCallback,useEffect,useRef,useState} from 'react';
import {content} from '../data/content';

export function useAmbientAudio() {
  const audio=useRef(null),resumeAfterReturn=useRef(false),voice=useRef(false),graph=useRef(null);
  const [muted,setMuted]=useState(false),[status,setStatus]=useState('idle');

  const setBackgroundGain=useCallback(()=>{
    const target=voice.current ? .3 : 1;
    const current=graph.current;
    if(current) {
      const now=current.context.currentTime;
      current.gain.gain.cancelScheduledValues(now);
      current.gain.gain.setTargetAtTime(target,now,.12);
    } else if(audio.current) audio.current.volume=target;
  },[]);

  const prepareGraph=useCallback(el=>{
    if(!graph.current) {
      const AudioContextClass=window.AudioContext || window.webkitAudioContext;
      if(AudioContextClass) {
        let context;
        try {
          context=new AudioContextClass();
          const gain=context.createGain();
          gain.gain.value=voice.current ? .6 : 1;
          gain.connect(context.destination);
          const source=context.createMediaElementSource(el);
          source.connect(gain);
          el.volume=1;
          graph.current={context,gain,source};
        } catch {
          if(context && !graph.current) void context.close().catch(()=>{});
          el.volume=voice.current ? .6 : 1;
        }
      }
    }
    const context=graph.current?.context;
    if(context?.state==='suspended' || context?.state==='interrupted') {
      void context.resume().catch(()=>setStatus('blocked'));
    }
  },[]);

  const play=useCallback((retry=false)=>{
    const el=audio.current;if(!el) return;
    if(retry && el.error) el.load();
    prepareGraph(el);
    setStatus('loading');
    const result=el.play();
    if(result) void result.catch(error=>{
      if(error.name==='AbortError') return;
      setStatus(error.name==='NotAllowedError'?'blocked':'error');
    });
  },[prepareGraph]);

  useEffect(()=>{
    const el=audio.current;if(!el) return;
    function pauseOnLeave() {
      if(!el.paused) resumeAfterReturn.current=true;
      el.pause();
    }
    function resumeOnReturn() {
      if(document.hidden || !document.hasFocus() || !resumeAfterReturn.current) return;
      resumeAfterReturn.current=false;play();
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
  },[play]);

  function start() {
    const el=audio.current;if(!el) return;
    play();
  }
  function toggleMute() {
    const el=audio.current;if(!el) return;
    if((el.paused || graph.current?.context.state==='suspended' || graph.current?.context.state==='interrupted') && !document.hidden) {
      el.muted=false;setMuted(false);play(true);return;
    }
    el.muted=!el.muted;setMuted(el.muted);
  }
  const onVoicePlaying=useCallback(value=>{
    voice.current=value;
    setBackgroundGain();
  },[setBackgroundGain]);
  function stop() {
    const el=audio.current;if(!el) return;
    resumeAfterReturn.current=false;
    el.pause();el.currentTime=0;voice.current=false;setBackgroundGain();setStatus('idle');
  }
  const element=<audio ref={audio} src={content.paths.ambient} loop preload="metadata"
    onPlaying={()=>setStatus('playing')} onWaiting={()=>setStatus('loading')}
    onPause={()=>setStatus(previous=>previous==='error'||previous==='blocked'?previous:'paused')}
    onError={()=>setStatus('error')}/>;
  return {element,start,stop,muted,toggleMute,onVoicePlaying,
    needsPlay:status==='blocked'||status==='error'||status==='paused',loading:status==='loading'};
}
