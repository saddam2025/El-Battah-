import test from 'node:test';
import assert from 'node:assert/strict';
import {STOPS,HORIZON,STOP_DEPTH,footLine,projectPoint,stopPosition,travelDistance,approachStrength} from '../src/world/JourneyPath.js';
import {content} from '../src/data/content.js';

test('stops face screen-left and arrive at the same near depth',()=>{
  assert.deepEqual(STOPS.map(s=>s.label),content.trees.map(t=>t.label));
  assert.deepEqual(STOPS.map(s=>s.side),[-1,-1,-1,-1]);
  for(let i=0;i<STOPS.length;i++) {
    const s=STOPS[i],p=projectPoint(s.depth,s.side*.30,stopPosition(i),1200,800);
    assert.ok(Math.abs(p.scale-1/STOP_DEPTH)<1e-8);
    assert.ok(Math.abs(p.x-1200*(.5+s.side*.30/STOP_DEPTH))<1e-8);
    assert.equal(approachStrength(stopPosition(i),i),1);
  }
  assert.equal(travelDistance(),stopPosition(3));
});

test('forward movement grows objects and moves them outward and down',()=>{
  const far=projectPoint(5,-.30,0,1200,800);
  const near=projectPoint(5,-.30,4,1200,800);
  assert.ok(near.scale>far.scale && near.x<far.x && near.y>far.y);
  assert.ok(far.y>800*HORIZON);
  assert.equal(projectPoint(5,-.30,5,1200,800),null);
});

test('foot line leaves space for the panel on desktop and mobile',()=>{
  for(const [height,mobile] of [[800,false],[800,true],[340,true]]) {
    const foot=footLine(height,mobile);
    assert.ok(foot>HORIZON && foot<1);
    assert.ok((1-foot)*height>=(mobile?140:120)-1e-8);
  }
});
