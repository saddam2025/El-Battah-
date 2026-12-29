import {content} from '../data/content.js';
export const STOPS = [
  {kind:'birch',depth:5},{kind:'pine',depth:9},
  {kind:'willow',depth:13},{kind:'ancient',depth:17}
].map((stop,i)=>({...stop,id:content.trees[i].id,label:content.trees[i].label,side:-1}));

export const CAT_DEPTH=1;
export const STOP_DEPTH=1.2;
export const LOOK_HOLD_FRAME=202;
export const HORIZON=.42;
export function stopPosition(index) {return STOPS[index].depth-STOP_DEPTH;}
export function travelDistance() {return stopPosition(STOPS.length-1);}
export function footLine(height,mobile=false) {
  return 1-Math.max(mobile?140:120,height*(mobile ? .20 : .18))/height;
}
export function smoothstep(x) {
  const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);
}
export function projectPoint(depth,side,camera,width,height,foot=footLine(height,width<=700)) {
  const distance=depth-camera;
  if(distance<=.15) return null;
  const scale=CAT_DEPTH/distance;
  return {x:width*(.5+side*scale),y:height*(HORIZON+(foot-HORIZON)*scale),scale,distance};
}
export function approachStrength(camera,index) {
  return Math.max(0,1-Math.abs(camera-stopPosition(index))/2.4);
}

// All dimensions below are world dimensions measured at CAT_DEPTH.
// The nominal cat height is its walking silhouette, excluding transparent canvas.
export function sceneMetrics(kind,width,height) {
  const canvasH=height*(width<=700 ? .31 : .35);
  const H=canvasH*.78;
  if(kind==='cat') return {H,boxWidth:canvasH*16/9,boxHeight:canvasH};
  if(kind==='special') {
    const visibleHeight=2.6*H*STOP_DEPTH;
    const boxHeight=visibleHeight/.88;
    return {H,boxWidth:Math.min(boxHeight*4/3,width*.76*STOP_DEPTH),boxHeight};
  }
  if(kind==='stopBench') return {H,boxWidth:.8*H*571/599,boxHeight:.8*H};
  if(kind==='lamp') return {H,boxWidth:2.2*H*70/220,boxHeight:2.2*H};
  if(kind==='bench') return {H,boxWidth:1.1*H/.8,boxHeight:.65*H/.88};
  if(kind==='forest') return {H,boxWidth:1.2*H*10/9,boxHeight:1.2*H};
  return {H,boxWidth:0,boxHeight:0};
}

// Near trees move outward faster as they pass the viewer.
export function projectObject(kind,depth,side,camera,width,height,size=1,metrics=sceneMetrics(kind,width,height),foot=footLine(height,width<=700)) {
  const distance=depth-camera;
  const outward=kind==='special'?Math.sign(side)*3*Math.max(0,STOP_DEPTH-distance)**2:0;
  const p=projectPoint(depth,side,camera,width,height,foot);
  if(!p) return null;
  p.x+=width*outward;
  const m=metrics;
  const boxWidth=m.boxWidth*p.scale*size,boxHeight=m.boxHeight*p.scale*size;
  return {...p,boxWidth,boxHeight,H:m.H};
}
export function catBounds(width,height) {
  const p=projectObject('cat',CAT_DEPTH,0,0,width,height);
  // Conservative envelope for all recorded poses, including the invitation.
  return {left:p.x-.56*p.H,right:p.x+.56*p.H,top:p.y-1.30*p.H,bottom:p.y+.08*p.H};
}
export function objectBounds(kind,p) {
  if(!p) return null;
  if(kind==='stopBench') return {left:p.x-p.boxWidth/2,right:p.x+p.boxWidth/2,top:p.y-p.boxHeight,bottom:p.y};
  const anchor=kind==='special' ? .92 : kind==='bench' ? .98 : kind==='lamp' ? .99 : 1;
  const left=kind==='bench' ? 23/160 : kind==='lamp' ? 17/70 : 0;
  const right=kind==='bench' ? 151/160 : kind==='lamp' ? 53/70 : 1;
  const top=kind==='bench' ? .10 : kind==='lamp' ? 3/220 : 0;
  return {left:p.x+p.boxWidth*(left-.5),right:p.x+p.boxWidth*(right-.5),
    top:p.y+p.boxHeight*(top-anchor),bottom:p.y+p.boxHeight*(1-anchor)};
}
export function intersects(a,b) {
  return !!a && !!b && a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top;
}
export function objectOpacity(kind,p,width,height,cat=catBounds(width,height)) {
  if(!p) return 0;
  if(kind==='cat') return 1;
  const bounds=objectBounds(kind,p);
  let opacity=kind==='special'?smoothstep((p.distance-1.01)/(STOP_DEPTH-1.01)):1;
  // Fade before crossing the cat's depth whenever projected bounds approach it.
  const dx=Math.max(0,cat.left-bounds.right,bounds.left-cat.right);
  const dy=Math.max(0,cat.top-bounds.bottom,bounds.top-cat.bottom);
  const clearance=smoothstep(Math.hypot(dx,dy)/Math.max(1,p.H*.15));
  const near=1-smoothstep((p.distance-1.02)/.08);
  opacity*=1-near*(1-clearance);
  return opacity;
}
export function catDrawIndex(sortedDepths,camera) {
  // Find the first object at or in front of the cat in the far-to-near list.
  let lo=0,hi=sortedDepths.length;
  while(lo<hi) {
    const mid=(lo+hi)>>>1;
    if(sortedDepths[mid]-camera>CAT_DEPTH) lo=mid+1;else hi=mid;
  }
  return 2*lo+1;
}
