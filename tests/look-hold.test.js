import test from 'node:test';
import assert from 'node:assert/strict';
import {journeyClips,journeyDuration,journeyFrame,LOOK_FRAME,poseState} from '../src/character/journeyClips.js';
import {LOOK_HOLD_FRAME} from '../src/world/JourneyPath.js';

test('each stop reaches the recorded left-facing look',()=>{
  assert.equal(LOOK_FRAME,202);
  assert.equal(LOOK_FRAME,LOOK_HOLD_FRAME);
  for(let i=0;i<4;i++) {
    assert.ok(journeyDuration(i)>0);
    assert.equal(journeyFrame(i,1),202);
    assert.equal(journeyFrame(i,0),i===0?86:203);
    assert.equal(poseState(journeyFrame(i,1)),'walkingLookBack');
  }
});

test('release follows the held frame and uses only recorded frames',()=>{
  for(let i=1;i<4;i++) {
    assert.deepEqual(journeyClips(i)[0],[203,238]);
    for(let n=0;n<=1000;n++) {
      const frame=journeyFrame(i,n/1000);
      assert.ok(Number.isInteger(frame) && frame>=118 && frame<=238);
    }
  }
});
