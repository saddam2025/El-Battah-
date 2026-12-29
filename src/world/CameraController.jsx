import React,{forwardRef,useImperativeHandle,useLayoutEffect,useRef} from 'react';
import {gsap} from 'gsap';
import {STOPS,CAT_DEPTH,stopPosition,travelDistance,projectObject,sceneMetrics,objectOpacity,catDrawIndex,approachStrength,catBounds,footLine} from './JourneyPath';
import {journeyDuration} from '../character/journeyClips';
const easeTravel=gsap.parseEase('power2.inOut');

export const CameraController=forwardRef(function CameraController(
  {width,height,onArrival,onTravel,onUpdate,children},ref
) {
  const layers=useRef(null), camera=useRef({distance:0}), tween=useRef(null);
  const callbacks=useRef({onArrival,onTravel,onUpdate});
  callbacks.current={onArrival,onTravel,onUpdate};
  const viewport=useRef({width,height});
  viewport.current={width,height};
  const objects=useRef([]), stops=useRef([]), cat=useRef(null), depths=useRef([]);
  const prepared=useRef(null);

  function paint() {
    const {width:w,height:h}=viewport.current;
    if(!prepared.current) return;
    const {metrics,foot,bounds}=prepared.current;
    const distance=camera.current.distance;
    for(const item of objects.current) {
      if(w>700 && !item.assetsRequested && item.depth-distance<8) {
        item.assetsRequested=true;
        // Keep the small image visible until the full-resolution layer is ready.
        for(const source of item.el.querySelectorAll('[data-scene-srcset]')) {
          const preload=new Image();
          preload.onload=()=>{source.srcset=source.dataset.sceneSrcset;};
          preload.src=source.dataset.sceneSrcset;
        }
      }
      const p=projectObject(item.kind,item.depth,item.side,distance,w,h,item.size,metrics[item.kind],foot);
      const el=item.el;
      const groundMark=item.kind==='mark';
      const margin=groundMark?16:p?.boxWidth/2+16;
      if(!p || (groundMark && p.y>h*1.05) || p.x < -margin || p.x > w+margin || p.y-p.boxHeight>h) {
        if(item.visible!==false) {el.style.visibility='hidden';item.visible=false;}
        continue;
      }
      if(!item.visible) {el.style.visibility='visible';item.visible=true;}
      const position=p.x.toFixed(1)+'px,'+p.y.toFixed(1)+'px';
      // Avoid forcing a separate GPU layer for each phone scenery object.
      const transform=(w<=700?'translate('+position+')':'translate3d('+position+',0)')+' scale('+p.scale.toFixed(4)+')';
      if(item.transform!==transform) {el.style.transform=transform;item.transform=transform;}
      if(!groundMark) {
        const opacity=item.kind!=='special' && p.distance>=1.1?1:objectOpacity(item.kind,p,w,h,bounds);
        const value=opacity.toFixed(3);
        if(item.opacity!==value) {el.style.opacity=value;item.opacity=value;}
      }
    }
    if(cat.current) {
      const p=projectObject('cat',distance+CAT_DEPTH,0,distance,w,h);
      const el=cat.current;
      el.style.transform='translate3d('+p.x+'px,'+p.y+'px,0) scale('+p.scale+')';
      el.style.zIndex=String(catDrawIndex(depths.current,distance));
    }
    for(const el of stops.current) {
      const strength=approachStrength(distance,Number(el.dataset.stop));
      el.style.setProperty('--approach',String(strength*strength*(3-2*strength)));
    }
    callbacks.current.onUpdate?.(distance);
  }
  useLayoutEffect(()=>{
    if(!layers.current) return;
    const kinds=['mark','forest','bench','stopBench','lamp','special','cat'];
    prepared.current={
      metrics:Object.fromEntries(kinds.map(kind=>[kind,sceneMetrics(kind,width,height)])),
      foot:footLine(height,width<=700),bounds:catBounds(width,height)
    };
    objects.current=Array.from(layers.current.querySelectorAll('[data-depth-object]'),el=>({
      el,depth:Number(el.dataset.depthObject),side:Number(el.dataset.side),
      kind:el.dataset.kind || 'mark',size:Number(el.dataset.size || 1)
    }));
    cat.current=layers.current.querySelector('[data-depth-cat]');
    depths.current=objects.current.filter(o=>o.kind!=='mark').map(o=>o.depth);
    function setDimensions(el,kind,size=1) {
      const m=sceneMetrics(kind,width,height);
      el.style.setProperty('--box-w',(m.boxWidth*size)+'px');
      el.style.setProperty('--box-h',(m.boxHeight*size)+'px');
    }
    objects.current.forEach(o=>setDimensions(o.el,o.kind,o.size));
    if(cat.current) setDimensions(cat.current,'cat');
    stops.current=Array.from(layers.current.querySelectorAll('[data-stop]'));
    paint();
  },[width,height]);
  useLayoutEffect(()=>()=>{tween.current?.kill();},[]);

  useImperativeHandle(ref,()=>{
    function travelTo(target,{duration=4,stopIndex=null}={}) {
      tween.current?.kill();
      const destination=gsap.utils.clamp(0,travelDistance(),target);
      const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      callbacks.current.onTravel?.(true);
      tween.current=gsap.to(camera.current,{
        distance:destination,duration:reduced?0:duration,ease:'power2.inOut',
        onUpdate:paint,onComplete:()=>{
          paint();callbacks.current.onTravel?.(false);
          if(stopIndex!==null) callbacks.current.onArrival?.(stopIndex);
        }
      });
    }
    return {
      travelTo,
      beginDriven() {
        tween.current?.kill();callbacks.current.onTravel?.(true);
      },
      driveTo(target,progress) {
        const eased=easeTravel(Math.max(0,Math.min(1,progress)));
        const from=camera.current.driveFrom ?? camera.current.distance;
        camera.current.driveFrom=from;
        camera.current.distance=from+(gsap.utils.clamp(0,travelDistance(),target)-from)*eased;
        paint();
      },
      endDriven() {
        delete camera.current.driveFrom;callbacks.current.onTravel?.(false);
      },
      goToStop:index=>{
        if(index<0 || index>=STOPS.length) return;
        const duration=journeyDuration(index);
        travelTo(stopPosition(index),{duration,stopIndex:index});
      },
      getPosition:()=>camera.current.distance,
      pause:()=>{tween.current?.kill();callbacks.current.onTravel?.(false);},
      reset:()=>travelTo(0,{duration:0})
    };
  },[]);
  return <div className="world-layers depth-world" ref={layers}>{children}</div>;
});

