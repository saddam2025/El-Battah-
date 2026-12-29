import test from 'node:test';
import assert from 'node:assert/strict';
import {frameAtProgress,frameTime,sequenceDuration,SEQUENCES,TRAVEL_RANGES} from '../src/character/sequences.js';
import times from '../src/character/sourceTiming.json' with {type:'json'};

test('source timing covers all 238 frames in order',()=>{
  assert.equal(times.length,238);
  assert.ok(times.every((v,i)=>i===0 || v>times[i-1]));
});
test('ranges preserve exact endpoints and monotonic playback',()=>{
  for(const range of [...Object.values(SEQUENCES),...TRAVEL_RANGES]) {
    assert.equal(frameAtProgress(range,0),range[0]);
    assert.equal(frameAtProgress(range,1),range[1]);
    let previous=range[0];
    for(let i=0;i<=100;i++) {
      const frame=frameAtProgress(range,i/100);
      assert.ok(frame>=previous && frame<=range[1]);previous=frame;
    }
    assert.ok(sequenceDuration(range)>0);
    assert.equal(frameTime(range[0]),times[range[0]-1]);
  }
});
