import test from 'node:test';
import assert from 'node:assert/strict';
import {frameStart,frameEnd,frameForTime,clipLength,locateTime,timelineLength} from '../src/character/videoTimeline.js';
import {journeyClips,LOOK_FRAME} from '../src/character/journeyClips.js';
import {VideoPlayer} from '../src/character/VideoPlayer.js';

test('video timestamps cover every source frame and preserve clip boundaries',()=>{
  assert.equal(frameStart(1),0);assert.equal(frameEnd(238),9.9);
  for(let n=1;n<=238;n++) {
    assert.ok(frameEnd(n)>frameStart(n));
    assert.equal(frameForTime((frameStart(n)+frameEnd(n))/2),n);
  }
  for(let i=0;i<4;i++) {
    const clips=journeyClips(i),duration=timelineLength(clips);
    assert.equal(locateTime(clips,0).time,frameStart(clips[0][0]));
    const end=locateTime(clips,duration);
    assert.equal(end.done,true);
    assert.equal(end.time,frameEnd(LOOK_FRAME));
    if(clips.length>1) assert.equal(locateTime(clips,clipLength(clips[0])).time,frameStart(clips[1][0]));
  }
});

test('unavailable WebGL keeps the journey clock and completion usable',()=>{
  const oldRAF=globalThis.requestAnimationFrame,oldCancel=globalThis.cancelAnimationFrame;
  let callback;
  globalThis.requestAnimationFrame=fn=>{callback=fn;return 1;};
  globalThis.cancelAnimationFrame=()=>{};
  const video={addEventListener(){},removeEventListener(){},pause(){}};
  const canvas={getContext(){return null;},addEventListener(){},removeEventListener(){}};
  try {
    const player=new VideoPlayer(video,canvas,()=>{});
    let done=false,progress=0;
    player.run([[34,56]],{onProgress:p=>{progress=p;},onComplete:()=>{done=true;}});
    callback(player.job.clock+100);
    assert.ok(progress>0 && progress<1);
    callback(player.job.clock+5000);
    assert.equal(done,true);assert.equal(progress,1);
    player.destroy();
  } finally {
    globalThis.requestAnimationFrame=oldRAF;globalThis.cancelAnimationFrame=oldCancel;
  }
});
