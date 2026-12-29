import React,{useEffect,useRef,useState} from 'react';
import {content} from '../data/content';
import {waveformPeaks} from './waveform';

export function AudioCard({onVoicePlaying}) {
  const audio=useRef(null);
  const [status,setStatus]=useState('loading'),[peaks,setPeaks]=useState([]);
  const [duration,setDuration]=useState(0),[time,setTime]=useState(0),[playing,setPlaying]=useState(false);
  useEffect(()=>{
    if(!content.paths.voice) {setStatus('missing');return;}
    let live=true,context;
    const abort=new AbortController();
    async function decode() {
      try {
        const response=await fetch(content.paths.voice,{signal:abort.signal});
        if(!response.ok || response.headers.get('content-type')?.includes('text/html')) throw Error('Audio unavailable');
        const bytes=await response.arrayBuffer();
        const AudioContextClass=window.AudioContext || window.webkitAudioContext;
        if(!AudioContextClass) throw Error('Audio decoding unavailable');
        context=new AudioContextClass();
        const buffer=await context.decodeAudioData(bytes);
        if(live) {
          const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
          setPeaks(waveformPeaks(channels));setDuration(buffer.duration);setStatus('ready');
        }
      } catch {if(live) setStatus('missing');}
      finally {if(context && context.state!=='closed') void context.close().catch(()=>{});}
    }
    void decode();
    return ()=>{live=false;abort.abort();onVoicePlaying(false);};
  },[onVoicePlaying]);
  useEffect(()=>{
    const el=audio.current;
    return ()=>{el?.pause();};
  },[status]);
  async function toggle() {
    if(!audio.current) return;
    if(!audio.current.paused) audio.current.pause();
    else try {await audio.current.play();} catch {setStatus('missing');}
  }
  function seek(value) {
    if(!audio.current || !duration) return;
    audio.current.currentTime=Math.max(0,Math.min(duration,value));setTime(audio.current.currentTime);
  }
  function setPlay(value) {setPlaying(value);onVoicePlaying(value);}
  return <section className="voice-card">
    {status==='loading' && <div className="voice-pending" aria-hidden="true"><span/><span/><span/><span/><span/></div>}
    {status==='missing' && <div className="voice-pending" aria-hidden="true"><span/><span/><span/><span/><span/></div>}
    {status==='ready' && <>
      <audio ref={audio} src={content.paths.voice} preload="metadata" onPlay={()=>setPlay(true)}
        onPause={()=>setPlay(false)} onEnded={()=>setPlay(false)} onError={()=>{setPlay(false);setStatus('missing');}}
        onTimeUpdate={()=>setTime(audio.current?.currentTime || 0)}/>
      <div className="waveform-control">
        <svg viewBox={'0 0 '+peaks.length*4+' 64'} preserveAspectRatio="none" role="img" aria-label={content.ui.waveform}>
          {peaks.map((p,i)=><rect key={i} x={i*4+1} y={32-Math.max(2,p*29)} width="2.5"
            height={Math.max(4,p*58)} rx="1.25" className={i/peaks.length<time/duration?'played':''}/>)}
        </svg>
        <input type="range" min="0" max={duration || 1} step=".01" value={Math.min(time,duration || 1)}
          onChange={e=>seek(Number(e.target.value))} aria-label={content.ui.seek}/>
      </div>
      <button type="button" onClick={toggle} aria-label={playing?content.ui.pause:content.ui.play}>
        {playing?<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM15 5h4v14h-4z"/></svg>:<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 4 13 8-13 8z"/></svg>}
      </button>
    </>}
  </section>;
}
