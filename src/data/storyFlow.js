export function nextStop(completed,count=4) {
  for(let i=0;i<count;i++) if(!completed.includes(i)) return i;
  return -1;
}
export function canOpenStop(index,{begun,started,moving,active,ended,arrived,next}) {
  return begun && started && !moving && active===null && !ended && index===next && arrived===index;
}
