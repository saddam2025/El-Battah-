import React, { useEffect, useRef, useState } from 'react';
import { AppleEmojiText } from './AppleEmojiText';
import {cardMediaSource} from '../data/cardMedia';
import waveform from '../data/voiceWaveform.json';
import {downloadVoice,subscribeToVoiceDownload,voiceDownloadSnapshot} from '../data/voiceDownload';

const BARS = waveform.peaks.length;
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const css = `
.vlc{--u:min(.665px,.13965vw);position:relative;width:calc(335*var(--u));height:calc(605*var(--u));font-family:Cairo,Tahoma,Arial,sans-serif;color:#6e0f36;margin-top:0}
.vlc *{box-sizing:border-box;margin:0;padding:0}
.vlc-photo{position:absolute;z-index:3;left:calc(-106*var(--u));top:calc(3*var(--u));width:calc(170*var(--u));height:calc(212*var(--u));padding:calc(9*var(--u)) calc(9*var(--u)) calc(36*var(--u));background:#fdeef2;transform:rotate(-18deg);border-radius:calc(5*var(--u));box-shadow:0 6px 18px #0005}
.vlc-photo img{width:100%;height:100%;object-fit:contain}
.vlc-card{position:absolute;z-index:1;inset:calc(30*var(--u)) 0 0;direction:rtl;display:flex;flex-direction:column;align-items:center;text-align:center;padding:calc(50*var(--u)) calc(24*var(--u)) calc(22*var(--u));background:linear-gradient(#fde8ea,#fbdfe4);border:calc(2*var(--u)) solid #b53a68;border-radius:calc(30*var(--u));box-shadow:inset 0 0 0 calc(5*var(--u)) #fff0f4,inset 0 0 0 calc(6*var(--u)) #e78aab,0 10px 30px #0006}
.vlc-tab{position:absolute;top:calc(-24*var(--u));left:50%;transform:translateX(-50%);width:calc(62*var(--u));height:calc(46*var(--u));border-radius:50% 50% 35% 35%;background:#fff0f4;color:#ee3f77;font-size:calc(40*var(--u));line-height:calc(46*var(--u))}
.vlc h2{font-size:calc(27*var(--u));font-weight:800;line-height:1.55}
.vlc-player{margin:auto 0;width:100%;padding:calc(18*var(--u)) calc(16*var(--u)) calc(16*var(--u));background:#fff6f8;border-radius:calc(24*var(--u));box-shadow:0 8px 22px #b53a6833}
.vlc-label{font-size:calc(17*var(--u));font-weight:700}
.vlc-wave{position:relative;direction:ltr;display:flex;align-items:center;justify-content:space-between;height:calc(72*var(--u));margin:calc(12*var(--u)) 0 calc(4*var(--u))}
.vlc-wave i{width:calc(4*var(--u));border-radius:9px;background:#efbccd;transition:background .2s}.vlc-wave i.on{background:#b01455}
.vlc-wave.live i{animation:vlc-beat .7s ease-in-out infinite alternate}@keyframes vlc-beat{to{transform:scaleY(.65)}}
.vlc-wave input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}.vlc-wave:focus-within{outline:2px solid #b01455;outline-offset:4px}
.vlc-time{direction:ltr;display:flex;justify-content:space-between;font-size:calc(14*var(--u));font-weight:700}
.vlc-play{width:calc(62*var(--u));height:calc(62*var(--u));margin-top:calc(8*var(--u));border:0;border-radius:50%;display:inline-grid;place-items:center;background:#84103f;color:#fff;cursor:pointer;box-shadow:0 6px 16px #84103f66}
.vlc-play svg{width:45%;height:45%;fill:currentColor}.vlc button:disabled{opacity:.5;cursor:default}.vlc button:focus-visible{outline:3px solid #ff5c93;outline-offset:3px}
.vlc .vlc-play:hover,.vlc .vlc-play:active,.vlc .vlc-end:hover,.vlc .vlc-end:active{background:#84103f;color:#fff}
.vlc-play[aria-busy=true]{opacity:.7}
.vlc .vlc-play[aria-busy=true]{opacity:1}
.vlc-play .vlc-progress{width:80%;height:80%;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;transform:rotate(-90deg)}
.vlc-progress.unknown{animation:vlc-spin .8s linear infinite}@keyframes vlc-spin{to{transform:rotate(270deg)}}
.vlc-play .vlc-percent{position:absolute;font-size:calc(12*var(--u));font-weight:700;line-height:1}
.vlc-play{position:relative}
.vlc-divider{margin-bottom:calc(14*var(--u));color:#8c1a48;font-size:calc(16*var(--u))}
.vlc-end{border:calc(2*var(--u)) solid #b53a68;border-radius:999px;background:#84103f;color:#fff;cursor:pointer;padding:calc(10*var(--u)) calc(30*var(--u));font:700 calc(19*var(--u)) Cairo,Tahoma,Arial,sans-serif}
@media(prefers-reduced-motion:reduce){.vlc-wave.live i{animation:none}}
`;

export default function VoiceLetterCard({ audioSrc, image, onFinish, onPlayChange }) {
  const audio = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(audioSrc ? waveform.duration : 0);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState(false);
  const [download, setDownload] = useState(()=>voiceDownloadSnapshot(audioSrc));

  useEffect(() => {
    setDownload(voiceDownloadSnapshot(audioSrc));
    const unsubscribe=subscribeToVoiceDownload(audioSrc,setDownload);
    void downloadVoice(audioSrc);
    return unsubscribe;
  }, [audioSrc]);

  useEffect(() => {
    const pauseWhenAway = () => { if (document.hidden) audio.current?.pause(); };
    const pauseOnLeave = () => audio.current?.pause();
    document.addEventListener('visibilitychange', pauseWhenAway);
    window.addEventListener('pagehide', pauseOnLeave);
    window.addEventListener('blur', pauseOnLeave);
    return () => {
      document.removeEventListener('visibilitychange', pauseWhenAway);
      window.removeEventListener('pagehide', pauseOnLeave);
      window.removeEventListener('blur', pauseOnLeave);
      audio.current?.pause();
    };
  }, []);

  const update = on => { setPlaying(on); onPlayChange?.(on); };
  const toggle = () => {
    if(download.status==='error' || error) {
      setError(false);setWaiting(false);
      void downloadVoice(audioSrc,{retry:true});
      return;
    }
    const element = audio.current;
    if (!element || download.status!=='ready') return;
    if (element.paused) {
      setError(false); setWaiting(true);
      void element.play().catch(() => { setWaiting(false); setError(true); });
    }
    else element.pause();
  };
  const readDuration = event => { if (Number.isFinite(event.target.duration)) setDuration(event.target.duration); };
  const progress = duration ? time / duration : 0;
  const loading=download.status==='idle' || download.status==='loading';
  const percent=download.total ? Math.min(100,Math.round(download.loaded/download.total*100)) : null;
  const retry=download.status==='error' || error;

  return <div className="vlc">
    <style>{css}</style>
    {image && <div className="vlc-photo"><img src={cardMediaSource(image)} alt="صورتنا" decoding="async" /></div>}
    <div className="vlc-card">
      <div className="vlc-tab" aria-hidden="true">♥</div>
      <h2>كل سنة وانتي معايا ي<br />بطبط<AppleEmojiText text="❤️ 🫶🏻" /></h2>
      <div className="vlc-player">
        {retry && <p className="vlc-label">الصوت مش راضي يشتغل، جربي تاني</p>}
        <div className={`vlc-wave${playing ? ' live' : ''}`}>
          {waveform.peaks.map((peak, index) => <i key={index} className={index / BARS < progress ? 'on' : ''}
            style={{ height: `${peak * 100}%`, animationDelay: `${(index % 6) * 0.11}s` }} />)}
          <input type="range" min="0" max={duration || 1} step="0.1" value={Math.min(time, duration || 1)}
            aria-label="مكان التشغيل" disabled={!duration || download.status!=='ready'}
            onChange={event => { if (audio.current) { audio.current.currentTime = +event.target.value; setTime(+event.target.value); } }} />
        </div>
        <div className="vlc-time"><span>{fmt(time)}</span><span>{fmt(duration)}</span></div>
        <button type="button" className="vlc-play" onClick={toggle} disabled={!audioSrc || loading} aria-busy={loading || waiting}
          aria-label={loading ? 'تحميل التسجيل' : retry ? 'إعادة التحميل' : playing ? 'إيقاف مؤقت' : 'تشغيل'}>
          {loading || waiting ? <>
            <svg className={'vlc-progress'+(percent===null || waiting?' unknown':'')} viewBox="0 0 40 40" aria-hidden="true">
              <circle cx="20" cy="20" r="17" opacity=".25"/><circle cx="20" cy="20" r="17" pathLength="100" strokeDasharray={`${percent===null || waiting?25:percent} 100`}/>
            </svg>
            {percent!==null && !waiting && <span className="vlc-percent">{percent}%</span>}
          </> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d={retry?'M12 5V2L7 7l5 5V9a6 6 0 1 1-5.6 8.2l-2 .8A8 8 0 1 0 12 5z':playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l14 8-14 8z'} /></svg>}
        </button>
      </div>
      <div className="vlc-divider" aria-hidden="true">──── ♥ ────</div>
      <button type="button" className="vlc-end" onClick={() => { audio.current?.pause(); onFinish?.(); }}>
        <AppleEmojiText text="خلصنا الرحلة 🫶🏽 🤍" />
      </button>
    </div>
    <audio ref={audio} src={download.url || undefined} preload="auto"
      onPlaying={() => { setWaiting(false); update(true); }} onPause={() => { setWaiting(false); update(false); }}
      onWaiting={() => setWaiting(true)} onCanPlay={() => setWaiting(false)}
      onEnded={() => { update(false); if (audio.current) audio.current.currentTime = 0; setTime(0); }}
      onTimeUpdate={event => setTime(event.target.currentTime)}
      onLoadedMetadata={readDuration} onDurationChange={readDuration}
      onError={() => { if (download.url) { setWaiting(false); setError(true); update(false); } }} />
  </div>;
}
