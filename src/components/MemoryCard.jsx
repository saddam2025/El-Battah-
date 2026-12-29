import React, { useLayoutEffect, useRef, useState } from 'react';
import { content } from '../data/content';
import { LoveLetterCard } from './LoveLetterCard';
import VoiceLetterCard from './VoiceLetterCard';

export function MemoryCard({ index, onFinished, onVoicePlaying }) {
  const dialog = useRef(null);
  const timer = useRef(0);
  const closing = useRef(false);
  const [entered, setEntered] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const tree = content.trees[index];

  useLayoutEffect(() => {
    const el = dialog.current;
    el.showModal();
    const raf = requestAnimationFrame(() => setEntered(true));
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer.current);
      el.close();
    };
  }, []);

  function close() {
    if (closing.current) return;
    closing.current = true;
    setLeaving(true);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timer.current = window.setTimeout(() => {
      dialog.current?.close();
      onFinished(index);
    }, reduced ? 0 : 380);
  }

  return <dialog
    className="memory-dialog pink-memory-card llc-dialog"
    ref={dialog}
    dir="rtl"
    data-entered={entered}
    data-leaving={leaving}
    style={{
      width: index === 3 ? 'calc(335 * min(1px, 0.23vw, 0.155vh))' : 'calc(335 * min(0.665px, 0.13965vw))',
      height: index === 3 ? 'calc(601 * min(1px, 0.23vw, 0.155vh))' : 'calc(605 * min(0.665px, 0.13965vw))',
      maxWidth: 'none',
      maxHeight: 'none',
      padding: 0,
      overflow: 'visible',
      color: 'inherit',
      background: 'transparent',
      border: 0,
      borderRadius: 0,
      boxShadow: 'none',
    }}
    aria-label={tree.title || 'الرسالة رقم '+(index+1)}
    onCancel={event => { event.preventDefault(); close(); }}
  >
    {index === 3
      ? <VoiceLetterCard audioSrc={content.paths.voice} image={content.paths.finalPhoto} onFinish={close} onPlayChange={onVoicePlaying} />
      : <LoveLetterCard index={index} tree={tree} onContinue={close} onVoicePlaying={onVoicePlaying} />}
  </dialog>;
}
