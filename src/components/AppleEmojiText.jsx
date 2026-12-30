import React from 'react';
import {cardMediaSource} from '../data/cardMedia';

const emojiFiles = {
  '🫶🏻':'1faf6-1f3fb.png',
  '🫶🏽':'1faf6-1f3fd.png',
  '♥️':'2665-fe0f.png',
  '❤️':'2764-fe0f.png',
  '👀':'1f440.png',
  '😂':'1f602.png',
  '🧅':'1f9c5.png',
  '🤍':'1f90d.png',
};
const emojiPattern = /(🫶🏻|🫶🏽|♥️|❤️|👀|😂|🧅|🤍)/gu;

export function AppleEmojiText({ text = '' }) {
  return String(text).split(emojiPattern).map((part, index) => {
    const file = emojiFiles[part];
    return file
      ? <img key={index} className="apple-emoji" style={{width:'1.15em',height:'1.15em',objectFit:'contain',verticalAlign:'-0.2em',marginInline:'0.06em'}} src={cardMediaSource('/assets/emoji/apple/64/' + file)} alt={part} />
      : <React.Fragment key={index}>{part}</React.Fragment>;
  });
}
