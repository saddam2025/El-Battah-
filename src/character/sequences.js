import times from './sourceTiming.json' with {type:'json'};

export const SEQUENCES = {
  idle:[1,33], pawRising:[34,40], invitation:[41,56], turning:[57,85],
  walking:[86,129], walkingLookBack:[130,158], turnAway:[159,170],
  walkAway:[171,196], secondLookBack:[197,218], finalTurn:[219,238]
};
export const TRAVEL_RANGES = [[86,129],[130,170],[171,196],[197,238]];
export function frameAtProgress([first,last], progress) {
  const p=Math.max(0,Math.min(1,progress));
  const t=times[first-1]+p*(times[last-1]-times[first-1]);
  let lo=first-1,hi=last-1;
  while(lo<hi) {
    const mid=Math.ceil((lo+hi)/2);
    if(times[mid]<=t) lo=mid; else hi=mid-1;
  }
  return lo+1;
}
export function frameTime(frame) { return times[frame-1]; }
export function sequenceDuration([first,last]) { return times[last-1]-times[first-1]+1/24; }
