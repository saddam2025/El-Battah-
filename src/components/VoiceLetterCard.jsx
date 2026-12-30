import React, { useEffect, useRef, useState } from 'react';
import { AppleEmojiText } from './AppleEmojiText';

const BARS = 36;
const IDLE = Array.from({ length: BARS }, (_, i) => 0.25 + 0.6 * Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)));
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const css = `
.vlc{--u:min(1px,.23vw,.155vh);position:relative;width:calc(335*var(--u));height:calc(601*var(--u));font-family:Cairo,Tahoma,Arial,sans-serif;color:#6e0f36;margin-top:0}
.vlc *{box-sizing:border-box;margin:0;padding:0}
.vlc-photo{position:absolute;z-index:3;left:calc(-106*var(--u));top:calc(3*var(--u));width:calc(170*var(--u));height:calc(212*var(--u));padding:calc(9*var(--u)) calc(9*var(--u)) calc(36*var(--u));background:#fdeef2;transform:rotate(-18deg);border-radius:calc(5*var(--u));box-shadow:0 6px 18px #0005}
.vlc-photo img{width:100%;height:100%;object-fit:cover}
.vlc-card{position:absolute;z-index:1;inset:calc(26*var(--u)) 0 0;direction:rtl;display:flex;flex-direction:column;align-items:center;text-align:center;padding:calc(50*var(--u)) calc(24*var(--u)) calc(22*var(--u));background:linear-gradient(#fde8ea,#fbdfe4);border:calc(2*var(--u)) solid #b53a68;border-radius:calc(30*var(--u));box-shadow:inset 0 0 0 calc(5*var(--u)) #fff0f4,inset 0 0 0 calc(6*var(--u)) #e78aab,0 10px 30px #0006}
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
.vlc-divider{margin-bottom:calc(14*var(--u));color:#8c1a48;font-size:calc(16*var(--u))}
.vlc-end{border:calc(2*var(--u)) solid #b53a68;border-radius:999px;background:#84103f;color:#fff;cursor:pointer;padding:calc(10*var(--u)) calc(30*var(--u));font:700 calc(19*var(--u)) Cairo,Tahoma,Arial,sans-serif}
@media(prefers-reduced-motion:reduce){.vlc-wave.live i{animation:none}}
`;

export default function VoiceLetterCard({ audioSrc, image, onFinish, onPlayChange }) {
  const audio = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [peaks, setPeaks] = useState(IDLE);
  const [error, setError] = useState(false);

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

  useEffect(() => {
    let alive = true;
    let context;
    setPeaks(IDLE); setTime(0); setDuration(0); setError(false); setPlaying(false);
    if (!audioSrc) return () => { alive = false; };
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return () => { alive = false; };
    context = new AudioContextClass();
    fetch(audioSrc)
      .then(response => { if (!response.ok) throw new Error('Audio unavailable'); return response.arrayBuffer(); })
      .then(bytes => context.decodeAudioData(bytes))
      .then(buffer => {
        const data = buffer.getChannelData(0);
        const step = Math.max(1, Math.floor(data.length / BARS));
        const raw = IDLE.map((_, i) => {
          let sum = 0;
          for (let j = i * step; j < Math.min((i + 1) * step, data.length); j++) sum += data[j] ** 2;
          return Math.sqrt(sum / step);
        });
        const max = Math.max(...raw) || 1;
        if (alive) { setPeaks(raw.map(value => Math.max(0.12, value / max))); setDuration(buffer.duration); }
      })
      .catch(() => { if (alive) setError(true); })
      .finally(() => { if (context && context.state !== 'closed') void context.close().catch(() => {}); });
    return () => { alive = false; };
  }, [audioSrc]);

  const update = on => { setPlaying(on); onPlayChange?.(on); };
  const toggle = () => {
    const element = audio.current;
    if (!element) return;
    if (element.paused) void element.play().catch(() => setError(true));
    else element.pause();
  };
  const readDuration = event => { if (Number.isFinite(event.target.duration)) setDuration(event.target.duration); };
  const progress = duration ? time / duration : 0;

  return <div className="vlc">
    <style>{css}</style>
    {image && <div className="vlc-photo"><img src={image} alt="صورتنا" loading="lazy" decoding="async" /></div>}
    <div className="vlc-card">
      <div className="vlc-tab" aria-hidden="true">♥</div>
      <h2>كل سنة وانتي معايا ي<br />بطبط<AppleEmojiText text="❤️ 🫶🏻" /></h2>
      <div className="vlc-player">
        {error && <p className="vlc-label">الصوت مش راضي يشتغل، جربي تاني</p>}
        <div className={`vlc-wave${playing ? ' live' : ''}`}>
          {peaks.map((peak, index) => <i key={index} className={index / BARS < progress ? 'on' : ''}
            style={{ height: `${peak * 100}%`, animationDelay: `${(index % 6) * 0.11}s` }} />)}
          <input type="range" min="0" max={duration || 1} step="0.1" value={Math.min(time, duration || 1)}
            aria-label="مكان التشغيل" disabled={!duration}
            onChange={event => { if (audio.current) { audio.current.currentTime = +event.target.value; setTime(+event.target.value); } }} />
        </div>
        <div className="vlc-time"><span>{fmt(time)}</span><span>{fmt(duration)}</span></div>
        <button type="button" className="vlc-play" onClick={toggle} disabled={!audioSrc}
          aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l14 8-14 8z'} /></svg>
        </button>
      </div>
      <div className="vlc-divider" aria-hidden="true">──── ♥ ────</div>
      <button type="button" className="vlc-end" onClick={() => { audio.current?.pause(); onFinish?.(); }}>
        <AppleEmojiText text="خلصنا الرحلة 🫶🏽 🤍" />
      </button>
    </div>
    <audio ref={audio} src={audioSrc || undefined} preload="metadata"
      onPlay={() => update(true)} onPause={() => update(false)}
      onEnded={() => { update(false); if (audio.current) audio.current.currentTime = 0; setTime(0); }}
      onTimeUpdate={event => setTime(event.target.currentTime)}
      onLoadedMetadata={readDuration} onDurationChange={readDuration}
      onError={() => audioSrc && setError(true)} />
  </div>;
}
