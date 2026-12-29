import {frameAtProgress,sequenceDuration} from './sequences.js';
import previewFootAnchors from './previewFootAnchors.json' with {type:'json'};

// Rendering and playback live outside React. The cache bounds decoded image retention.
export class FramePlayer {
  constructor(canvas, manifest, onError=()=>{}) {
    this.ctx=canvas.getContext('2d');
    this.manifest=manifest; this.onError=onError; this.cache=new Map();
    this.pending=new Map(); this.disposed=false; this.request=0; this.raf=0;
    this.running=false; this.frame=1;
    canvas.width=manifest.width; canvas.height=manifest.height;
  }
  load(frame) {
    if(this.cache.has(frame)) {
      const image=this.cache.get(frame);
      this.cache.delete(frame);this.cache.set(frame,image);
      return Promise.resolve(image);
    }
    if(this.pending.has(frame)) return this.pending.get(frame);
    const path=this.manifest.frames[frame-1];
    const promise=new Promise((resolve,reject)=>{
      const image=new Image();
      image.onload=()=>resolve(image);
      image.onerror=()=>reject(new Error('Cannot load character frame '+frame));
      image.src=path;
    }).then(image=>{
      if(!this.disposed) {
        this.cache.set(frame,image);
        while(this.cache.size>32) this.cache.delete(this.cache.keys().next().value);
      }
      return image;
    }).finally(()=>this.pending.delete(frame));
    this.pending.set(frame,promise);
    return promise;
  }

  preload([first,last],limit=12) {
    const end=Math.min(last,first+limit-1);
    const run=async()=>{
      for(let n=first;n<=end && !this.disposed;n+=4) {
        await Promise.all(Array.from({length:Math.min(4,end-n+1)},(_,i)=>this.load(n+i).catch(()=>null)));
      }
    };
    void run();
  }
  seek(frame, preloadRange=null) {
    if(this.disposed) return;
    this.frame=frame;
    const ticket=++this.request;
    const draw=image=>{
      if(this.disposed || ticket!==this.request) return;
      this.ctx.clearRect(0,0,this.ctx.canvas.width,this.ctx.canvas.height);
      // Preview extraction has small variations in the source framing.
      // Align the measured foot row without scaling or changing the source image.
      const offset=this.manifest.status==='preview'
        ? (680-(previewFootAnchors[frame-1] ?? 680))*this.manifest.height/720 : 0;
      const crop=this.manifest.crop;
      if(crop) this.ctx.drawImage(image,crop.x,crop.y,crop.width,crop.height);
      else this.ctx.drawImage(image,0,offset,this.ctx.canvas.width,this.ctx.canvas.height);
      if(preloadRange) {
        for(let n=frame+1;n<=Math.min(frame+8,preloadRange[1]);n++)
          this.load(n).catch(()=>{});
      }
    };
    if(this.cache.has(frame)) draw(this.cache.get(frame));
    else this.load(frame).then(draw).catch(error=>{
      if(!this.disposed && ticket===this.request) this.onError(error);
    });
  }
  play(range,{speed=1,onComplete=()=>{}}={}) {
    this.pause();
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.seek(range[1]);
      queueMicrotask(()=>{if(!this.disposed) onComplete();});
      return;
    }
    this.range=range;this.speed=Math.max(.1,speed);this.complete=onComplete;
    this.elapsed=0;this.running=true;this.last=null;
    this.seek(range[0],range);
    this.raf=requestAnimationFrame(this.tick);
  }
  tick=now=>{
    if(!this.running || this.disposed) return;
    if(this.last!==null) this.elapsed+=(now-this.last)/1000*this.speed;
    this.last=now;
    const duration=sequenceDuration(this.range);
    const p=Math.min(1,this.elapsed/duration);
    const frame=frameAtProgress(this.range,p);
    if(frame!==this.frame) this.seek(frame,this.range);
    if(p>=1) {
      this.running=false;this.last=null;
      const complete=this.complete;this.complete=null;complete?.();return;
    }
    this.raf=requestAnimationFrame(this.tick);
  };
  pause() {this.running=false;cancelAnimationFrame(this.raf);this.last=null;}
  resume() {
    if(!this.range || this.running || this.elapsed>=sequenceDuration(this.range)) return;
    this.running=true;this.last=null;this.raf=requestAnimationFrame(this.tick);
  }
  destroy() {
    this.pause();this.disposed=true;this.request++;
    this.cache.clear();this.pending.clear();
    this.ctx.clearRect(0,0,this.ctx.canvas.width,this.ctx.canvas.height);
  }
}
