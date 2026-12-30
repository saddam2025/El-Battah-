import React, { useState } from 'react';
import { content } from '../data/content';
import { AudioCard } from './AudioCard';
import { AppleEmojiText } from './AppleEmojiText';
import { cardMediaSource } from '../data/cardMedia';

const css = `
.llc{--u:min(0.665px,0.13965vw);position:relative;width:calc(335*var(--u));height:calc(605*var(--u));margin:0;font-family:Cairo,Tahoma,Arial,sans-serif;color:#6e0f36}
.llc *{box-sizing:border-box;margin:0;padding:0}
.llc-photo{position:absolute;z-index:3;left:calc(-106*var(--u));top:calc(7*var(--u));width:calc(170*var(--u));height:calc(212*var(--u));transform:rotate(-18deg);background:#fdeef2;border:calc(7*var(--u)) solid #fff8f5;border-radius:calc(5*var(--u));box-shadow:0 6px 18px #0005;overflow:hidden}
.llc-photo img{position:absolute;left:calc(3*var(--u));top:calc(4*var(--u));width:calc(150*var(--u));height:calc(165*var(--u));object-fit:contain;background:#f8dce2}
.llc-photo-placeholder{position:absolute;inset:calc(4*var(--u)) calc(3*var(--u)) calc(28*var(--u));display:grid;place-items:center;background:radial-gradient(ellipse,#f59ab4,#f9d7df 68%);font-size:calc(46*var(--u));color:#a4245a}
.llc-photo-mark{position:absolute;right:calc(14*var(--u));bottom:calc(5*var(--u));font-size:calc(20*var(--u));color:#e0487c}
.llc-card{position:absolute;z-index:1;inset:calc(30*var(--u)) 0 0;direction:rtl;text-align:center;background:linear-gradient(180deg,#fde8ea,#fbdfe4);border:calc(2*var(--u)) solid #b53a68;border-radius:calc(30*var(--u));box-shadow:inset 0 0 0 calc(5*var(--u)) #fff0f4,0 10px 30px #0005}
.llc-card:before{content:"";position:absolute;inset:calc(10*var(--u));border:1px solid #e58aa2;border-radius:calc(23*var(--u));pointer-events:none}
.llc-tab{position:absolute;z-index:2;top:calc(-24*var(--u));left:50%;transform:translateX(-50%);width:calc(62*var(--u));height:calc(48*var(--u));display:flex;align-items:center;justify-content:center;background:#fff0f4;border-radius:50% 50% 35% 35%}
.llc-title{position:absolute;top:calc(63*var(--u));width:100%;padding:0 calc(20*var(--u));display:flex;justify-content:center;align-items:center;gap:calc(10*var(--u));font-size:calc(33*var(--u));font-weight:800;line-height:1.3}
.llc-text{position:absolute;top:calc(185*var(--u));left:calc(14*var(--u));right:calc(14*var(--u));font-size:calc(23*var(--u));font-weight:700;line-height:1.55;display:grid;gap:calc(10*var(--u));}
.llc-text p{white-space:pre-wrap;overflow-wrap:anywhere}
.llc-text svg{display:inline-block;vertical-align:middle}
.llc-small{position:absolute;top:calc(377*var(--u));left:50%;transform:translateX(-50%)}
.llc-divider{position:absolute;top:calc(473*var(--u));left:calc(85*var(--u));right:calc(85*var(--u));display:flex;align-items:center;gap:calc(8*var(--u))}
.llc-divider span{flex:1;height:1px;background:#b9597c}
.llc-btn{position:absolute;bottom:calc(22*var(--u));left:50%;transform:translateX(-50%);width:calc(218*var(--u));height:calc(46*var(--u));display:flex;align-items:center;justify-content:center;gap:calc(10*var(--u));border:calc(2*var(--u)) solid #b53a68;border-radius:999px;background:#84103f;color:#fff;font:700 calc(18*var(--u)) Cairo,Tahoma,Arial,sans-serif;cursor:pointer;white-space:nowrap}
.llc-btn:hover{background:#9b164c}.llc-btn:focus-visible{outline:3px solid #ff5c93;outline-offset:2px}
.llc-petal{position:absolute;width:calc(24*var(--u));height:calc(14*var(--u));background:linear-gradient(135deg,#ff7aa5,#d91f62);border-radius:100% 15% 100% 30%}
.llc-memory .llc-tab,.llc-memory .llc-title svg,.llc-memory .llc-divider svg,.llc-memory .llc-btn svg,.llc-memory .llc-photo-mark,.llc-memory .llc-petal{display:none}
.llc-onion{font-size:calc(23*var(--u));line-height:1}
.llc-wish .llc-text{top:calc(140*var(--u));font-size:calc(18*var(--u));line-height:1.55}
.llc-wish .llc-small{display:none}
.llc-audio{position:absolute;top:calc(340*var(--u));left:calc(22*var(--u));right:calc(22*var(--u));max-height:calc(125*var(--u));overflow:hidden}
.llc-audio .voice-card{margin:0;padding:calc(5*var(--u));border:0;background:#f8d8df;color:#72133b;border-radius:calc(12*var(--u));font-size:calc(12*var(--u))}
.llc-audio .voice-card h3{font-size:calc(14*var(--u));margin:0 0 calc(3*var(--u))}
.llc-audio .voice-card p{font-size:calc(11*var(--u));line-height:1.3;color:#72133b}
.llc-audio .waveform-control{margin:calc(3*var(--u)) 0;background:#f1c7d0}
.llc-audio .waveform-control svg{height:calc(32*var(--u));fill:#bd5b78}.llc-audio .waveform-control svg .played{fill:#821a3c}
.llc-audio .voice-card button{display:grid;place-items:center;width:calc(30*var(--u));height:calc(30*var(--u));margin:0;padding:calc(5*var(--u));font-size:calc(11*var(--u));background:#84103f;color:#fff;border:0;border-radius:999px}
.llc-audio .voice-card button svg{width:100%;height:100%;fill:currentColor}
.voice-pending{height:calc(35*var(--u));display:flex;align-items:center;justify-content:center;gap:calc(4*var(--u))}
.voice-pending span{width:calc(3*var(--u));height:calc(10*var(--u));border-radius:99px;background:#a93b61}
.voice-pending span:nth-child(2),.voice-pending span:nth-child(4){height:calc(18*var(--u))}
.voice-pending span:nth-child(3){height:calc(25*var(--u))}
@media(prefers-reduced-motion:reduce){.llc-btn{transition:none}}
`;

function Heart({ size, color }) {
  return <svg viewBox="0 0 24 22" aria-hidden="true" fill={color} style={{ width: `calc(${size} * var(--u))`, height: 'auto', flex: 'none' }}><path d="M12 21.5C5 16 .5 12 .5 6.8.5 3 3.3.5 6.6.5c2.3 0 4.3 1.3 5.4 3.3 1.1-2 3.1-3.3 5.4-3.3 3.3 0 6.1 2.5 6.1 6.3 0 5.2-4.5 9.2-11.5 14.7Z" /></svg>;
}

export function LoveLetterCard({ index, tree, onContinue, onVoicePlaying }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const ui = content.ui;
  const title = tree.title ?? [ui.letterTitle, ui.memoryTitle, ui.wishTitle, ui.finalTitle][index];
  const photoPath = [content.paths.letterPhoto, content.paths.memoryPhoto, content.paths.wishPhoto, content.paths.finalPhoto][index];
  const photoAlt = index === 1 ? ui.memoryAlt : ui.finalAlt;
  const text = index === 0 ? tree.text || ui.letterPlaceholder
    : index === 1 ? tree.caption || ui.captionPlaceholder
      : index === 2 ? tree.caption || ui.wishPlaceholder
        : tree.text || ui.finalPlaceholder;

  return <div className="llc">
    <style>{css}</style>
    <div className="llc-photo" aria-hidden={!photoPath}>
      {photoPath && !photoFailed ? <img src={cardMediaSource(photoPath)} alt={photoAlt} decoding="async" onError={() => setPhotoFailed(true)} />
        : <div className="llc-photo-placeholder" aria-label={ui.photoPlaceholder}>♥</div>}
      <span className="llc-photo-mark" aria-hidden="true">♡</span>
    </div>
    <article className={'llc-card'+(index === 1 ? ' llc-memory' : index === 2 ? ' llc-wish' : '')}>
      <div className="llc-tab"><Heart size={40} color="#ee3f77" /></div>
      {title && <h2 className="llc-title">{title}{index !== 1 && <Heart size={28} color="#9c0f45" />}</h2>}
      <div className="llc-text"><p><AppleEmojiText text={text} /></p>{index === 3 && content.finalHeading && <p>{content.finalHeading}</p>}</div>
      {index !== 3 && <div className="llc-small">{index === 1 ? <span className="llc-onion"><AppleEmojiText text="🧅" /></span> : <Heart size={20} color="#a4245a" />}</div>}
      {index === 3 && <div className="llc-audio"><AudioCard onVoicePlaying={onVoicePlaying} /></div>}
      <div className="llc-divider"><span /><Heart size={15} color="#8c1a48" /><span /></div>
      <button type="button" className="llc-btn" onClick={onContinue}>
        {index === 3 ? <span aria-label="إغلاق">×</span> : <AppleEmojiText text={tree.button || ui.cardClose} />}
      </button>
      <i className="llc-petal" style={{ left: 'calc(14 * var(--u))', top: 'calc(480 * var(--u))', transform: 'rotate(30deg)' }} />
      <i className="llc-petal" style={{ left: 'calc(24 * var(--u))', top: 'calc(541 * var(--u))', transform: 'rotate(15deg)' }} />
      <i className="llc-petal" style={{ right: 'calc(18 * var(--u))', top: 'calc(530 * var(--u))', transform: 'rotate(-50deg)' }} />
    </article>
  </div>;
}
