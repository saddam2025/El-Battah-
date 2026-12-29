import {frameAtProgress,sequenceDuration} from './sequences.js';

// The release starts on the frame immediately following the held look.
export const LOOK_FRAME=202;
const first=[[86,LOOK_FRAME]];
const repeat=[[LOOK_FRAME+1,238],[118,LOOK_FRAME]];
export function journeyClips(index) { return index===0?first:repeat; }
export function journeyDuration(index) {
  return journeyClips(index).reduce((sum,range)=>sum+sequenceDuration(range),0);
}
export function journeyFrame(index,progress) {
  const clips=journeyClips(index);
  let t=Math.max(0,Math.min(1,progress))*journeyDuration(index);
  for(let i=0;i<clips.length;i++) {
    const range=clips[i],duration=sequenceDuration(range);
    if(t<duration || i===clips.length-1)
      return frameAtProgress(range,Math.min(1,t/Math.max(1/24,duration-1/24)));
    t-=duration;
  }
  return LOOK_FRAME;
}
export function poseState(frame) {
  if((frame>=130 && frame<=158)||(frame>=197 && frame<=218)) return 'walkingLookBack';
  if((frame>=159 && frame<=170)||(frame>=219 && frame<=238)) return 'turning';
  return 'walking';
}
