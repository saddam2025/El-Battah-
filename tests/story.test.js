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

test('approved character manifest references 238 valid cropped WebP files',async()=>{
  const m=JSON.parse(await readFile('public/character/manifest.json','utf8'));
  assert.equal(m.status,'approved');assert.equal(m.frames.length,238);
  assert.equal(new Set(m.frames).size,238);
  assert.ok(m.crop.x>=0 && m.crop.y>=0 && m.crop.x+m.crop.width<=m.width && m.crop.y+m.crop.height<=m.height);
  for(const path of m.frames) {
    assert.ok(path.startsWith('/character/frames/'));
    const bytes=await readFile('public'+path);
    assert.equal(bytes.toString('ascii',0,4),'RIFF');
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    assert.ok((await stat('public'+path)).size>12);
  }
});
