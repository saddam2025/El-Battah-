import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {nextStop,canOpenStop} from '../src/data/storyFlow.js';
import {waveformPeaks} from '../src/components/waveform.js';

test('cards open only in order after arrival and closing advances the gate',()=>{
  const state={begun:true,started:true,moving:false,active:null,ended:false,arrived:0,next:0};
  assert.equal(canOpenStop(0,state),true);
  for(const change of [{begun:false},{started:false},{moving:true},{active:0},{ended:true},{arrived:null}])
    assert.equal(canOpenStop(0,{...state,...change}),false);
  assert.equal(canOpenStop(1,state),false);
  for(let i=0;i<4;i++) {
    const completed=Array.from({length:i},(_,j)=>j);
    assert.equal(nextStop(completed),i);
  }
  assert.equal(nextStop([0,1,2,3]),-1);
});

test('waveform peaks come from all decoded channels',()=>{
  assert.deepEqual(waveformPeaks([]),[]);
  assert.deepEqual(waveformPeaks([new Float32Array([0,.25,0,.5]),new Float32Array([0,0,1,0])],2),[.25,1]);
  assert.deepEqual(waveformPeaks([new Float32Array(4)],2),[0,0]);
});

test('approved character manifest references a compact stacked video and still',async()=>{
  const m=JSON.parse(await readFile('public/character/manifest.json','utf8'));
  assert.equal(m.status,'approved');assert.equal(m.frameCount,238);
  assert.equal(m.duration,9.9);assert.equal(m.fps,30);
  assert.equal(m.texture.height,598);
  const video=await readFile('public'+m.video),still=await readFile('public'+m.still);
  assert.equal(video.toString('ascii',4,8),'ftyp');
  assert.ok(video.length<4000000);
  const mobile=await readFile('public'+m.mobileVideo);
  assert.equal(mobile.toString('ascii',4,8),'ftyp');
  assert.ok(mobile.length<2500000);
  assert.equal(still.toString('ascii',0,4),'RIFF');
  assert.equal(still.toString('ascii',8,12),'WEBP');
});
