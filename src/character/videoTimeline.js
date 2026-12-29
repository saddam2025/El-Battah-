import {frameTime} from './sequences.js';

export const VIDEO_END=9.9;
export const frameStart=frame=>Math.round(frameTime(frame)*30)/30;
export const frameEnd=frame=>frame===238?VIDEO_END:frameStart(frame+1);
export const clipLength=([a,b])=>frameEnd(b)-frameStart(a);
export const timelineLength=ranges=>ranges.reduce((n,r)=>n+clipLength(r),0);
export function frameForTime(time,first=1,last=238) {
  let lo=first,hi=last;
  while(lo<hi) {
    const mid=Math.ceil((lo+hi)/2);
    if(frameStart(mid)<=time) lo=mid;else hi=mid-1;
  }
  return lo;
}

// Convert elapsed source-video time into a clip and its media timestamp.
export function locateTime(ranges,elapsed) {
  let remaining=Math.max(0,elapsed);
  for(let i=0;i<ranges.length;i++) {
    const range=ranges[i],length=clipLength(range);
    if(remaining<length || i===ranges.length-1)
      return {index:i,time:frameStart(range[0])+Math.min(remaining,length),done:elapsed>=timelineLength(ranges)};
    remaining-=length;
  }
}
