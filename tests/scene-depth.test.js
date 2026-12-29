import test from 'node:test';
import assert from 'node:assert/strict';
import {STOPS,CAT_DEPTH,STOP_DEPTH,stopPosition,projectObject,sceneMetrics,catBounds,
  objectBounds,objectOpacity,intersects,catDrawIndex} from '../src/world/JourneyPath.js';
import {SCENE_OBJECTS} from '../src/world/sceneObjects.js';

const depths=SCENE_OBJECTS.map(o=>o.depth);
test('ground depth determines draw order through all four transitions',()=>{
  for(let leg=0;leg<4;leg++) {
    const from=leg?stopPosition(leg-1):0,to=stopPosition(leg);
    for(let step=0;step<=500;step++) {
      const camera=from+(to-from)*step/500,catZ=catDrawIndex(depths,camera);
      SCENE_OBJECTS.forEach((o,i)=>{
        const z=2*(i+1),distance=o.depth-camera;
        assert.equal(z<catZ,distance>CAT_DEPTH, o.id+' at '+camera);
      });
    }
  }
});

test('no foreground object can cover the cat on a 640 x 865 portrait journey',()=>{
  const width=640,height=865,cat=catBounds(width,height);
  for(let leg=0;leg<4;leg++) {
    const from=leg?stopPosition(leg-1):0,to=stopPosition(leg);
    for(let step=0;step<=1000;step++) {
      const camera=from+(to-from)*step/1000;
      for(const o of SCENE_OBJECTS) {
        const p=projectObject(o.kind,o.depth,o.side,camera,width,height,o.size||1);
        if(!p || p.distance>CAT_DEPTH) continue;
        const opacity=objectOpacity(o.kind,p,width,height);
        if(intersects(objectBounds(o.kind,p),cat))
          assert.equal(opacity,0,o.id+' covers the cat at '+camera);
      }
    }
  }
});

test('shared dimensions preserve requested proportions at equal depth',()=>{
  for(const [w,h] of [[640,865],[1440,900]]) {
    const H=sceneMetrics('cat',w,h).H;
    assert.equal(sceneMetrics('lamp',w,h).boxHeight,2.2*H);
    assert.ok(Math.abs(sceneMetrics('bench',w,h).boxWidth*.8-1.1*H)<1e-8);
    assert.ok(Math.abs(sceneMetrics('bench',w,h).boxHeight*.88-.65*H)<1e-8);
    const tree=projectObject('special',5,-.4,5-STOP_DEPTH,w,h);
    assert.ok(Math.abs(tree.boxHeight*.88-2.6*H)<1e-8);
    const near=projectObject('lamp',5,.65,4,w,h);
    const far=projectObject('lamp',5,.65,3,w,h);
    assert.equal(near.boxHeight,far.boxHeight*2);
  }
});

test('each stop bench is in front of the trunk and clear of the held cat and label',()=>{
  for(const [w,h] of [[640,865],[1440,900]]) {
    const canvas=sceneMetrics('cat',w,h);
    // Frame 202 alpha bounds in the unchanged 1280 x 720 source canvas.
    const held={left:w/2+(514/1280-.5)*canvas.boxWidth,right:w/2+(743/1280-.5)*canvas.boxWidth,
      top:0,bottom:h};
    for(let i=0;i<4;i++) {
      const tree=STOPS[i],camera=stopPosition(i);
      const bench=SCENE_OBJECTS.find(o=>o.id==='stop-bench-'+i);
      const t=projectObject('special',tree.depth,-.4,camera,w,h);
      const b=projectObject('stopBench',bench.depth,bench.side,camera,w,h);
      const bounds=objectBounds('stopBench',b);
      assert.ok(b.distance<t.distance && b.y>t.y && b.x>t.x);
      assert.ok(b.x>w/2 && t.x<w/2);
      assert.ok(bounds.left>=0 && bounds.right<=w && bounds.bottom<=h);
      assert.equal(intersects(bounds,held),false);
      for(const lamp of SCENE_OBJECTS.filter(o=>o.kind==='lamp')) {
        const light=objectBounds('lamp',projectObject('lamp',lamp.depth,lamp.side,camera,w,h));
        assert.equal(intersects(bounds,light),false,'Bench overlaps '+lamp.id);
      }
      const label={left:t.x-55/t.distance,right:t.x+55/t.distance,
        top:t.y+t.boxHeight*.11-16/t.distance,bottom:t.y+t.boxHeight*.11};
      assert.equal(intersects(bounds,label),false);
      assert.equal(objectOpacity('stopBench',b,w,h),1);
    }
  }
});

test('image stop benches have valid projections and remain visible at each stop',()=>{
  for(let i=0;i<4;i++) {
    const b=SCENE_OBJECTS.find(o=>o.id==='stop-bench-'+i);
    const p=projectObject('stopBench',b.depth,b.side,stopPosition(i),640,865);
    for(const key of ['x','y','scale','distance','boxWidth','boxHeight','H'])
      assert.ok(Number.isFinite(p[key]),key);
    assert.ok(p.boxWidth>0 && p.boxHeight>0);
    assert.equal(objectOpacity('stopBench',p,640,865),1);
    const bounds=objectBounds('stopBench',p);
    assert.ok(bounds.left>=0 && bounds.right<=640);
  }
});
