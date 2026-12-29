import {sequenceDuration,frameAtProgress} from './sequences.js';

// Keep only a small working set of decoded images, including in-flight loads.
export class FramePlayer {
  constructor(canvas,manifest,onError=()=>{}) {
    this.ctx=canvas.getContext('2d');this.manifest=manifest;this.onError=onError;
    this.cache=new Map();this.pending=new Map();this.disposed=false;
    this.request=0;this.raf=0;this.running=false;this.frame=1;
    canvas.width=manifest.width;canvas.height=manifest.height;
  }
  load(frame) {
    if(this.disposed) return Promise.reject(Error('Disposed'));
    if(this.cache.has(frame)) {
      const image=this.cache.get(frame);this.cache.delete(frame);this.cache.set(frame,image);
      return Promise.resolve(image);
    }
    if(this.pending.has(frame)) return this.pending.get(frame).promise;
    const path=this.manifest.frames[frame-1],image=new Image();
    let timer,fail;
    const promise=new Promise((resolve,reject)=>{
      fail=reject;
      timer=setTimeout(()=>reject(Error('Frame timed out '+frame)),20000);
      image.onload=()=>resolve(image);
      image.onerror=()=>reject(Error('Cannot load character frame '+frame));
      image.src=path;
    }).then(img=>{
      if(!this.disposed) {
        this.cache.set(frame,img);
        while(this.cache.size>32) {
          const victim=Array.from(this.cache.keys()).find(n=>!this.pinInvitation || n<34 || n>56);
          if(victim===undefined) break;
          this.cache.delete(victim);
        }
      }
      return img;
    }).finally(()=>{clearTimeout(timer);image.onload=null;image.onerror=null;this.pending.delete(frame);});
    this.pending.set(frame,{promise,image,fail});
    return promise;
  }
  async prime(frames,onProgress=()=>{}) {
    let done=0,next=0;
    const worker=async()=>{
      while(next<frames.length) {
        const frame=frames[next++];
        await this.load(frame);
        if(this.disposed) throw Error('Disposed');
        onProgress(++done,frames.length);
      }
    };
    await Promise.all(Array.from({length:3},worker));
  }
  preload([first,last],limit=4) {
    const ticket=this.warmTicket=(this.warmTicket || 0)+1;
    const run=async()=>{
      for(let n=first;n<=Math.min(last,first+limit-1) && !this.disposed && ticket===this.warmTicket;n++) {
        try {await this.load(n);} catch {return;}
      }
    };
    void run();
  }
  seek(frame,range=null) {
    if(this.disposed) return;
    this.frame=frame;
    const ticket=++this.request;
    const draw=image=>{
      if(this.disposed || ticket!==this.request) return;
      this.ctx.clearRect(0,0,this.ctx.canvas.width,this.ctx.canvas.height);
      const crop=this.manifest.crop;
      if(crop) this.ctx.drawImage(image,crop.x,crop.y,crop.width,crop.height);
      else this.ctx.drawImage(image,0,0,this.ctx.canvas.width,this.ctx.canvas.height);
      if(range && this.pending.size<2 && frame<range[1] && !this.cache.has(frame+1))
        this.load(frame+1).catch(()=>{});
    };
    if(this.cache.has(frame)) {this.load(frame).then(draw);return;}
    // Drop intermediate frames on slow connections instead of queuing the entire film.
    if(this.pending.size>=4) return;
    this.load(frame).then(draw).catch(error=>{
      if(!this.disposed && ticket===this.request) this.onError(error);
    });
  }
  play(range,{speed=1,onComplete=()=>{}}={}) {
    this.pause();
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.seek(range[1]);queueMicrotask(()=>{if(!this.disposed) onComplete();});return;
    }
    this.range=range;this.speed=Math.max(.1,speed);this.complete=onComplete;
    this.elapsed=0;this.running=true;this.last=null;
    this.seek(range[0],range);this.raf=requestAnimationFrame(this.tick);
  }
  tick=now=>{
    if(!this.running || this.disposed) return;
    if(this.last!==null) this.elapsed+=(now-this.last)/1000*this.speed;
    this.last=now;
    const duration=sequenceDuration(this.range),p=Math.min(1,this.elapsed/duration);
    const frame=frameAtProgress(this.range,p);
    if(frame!==this.frame || !this.cache.has(frame)) this.seek(frame,this.range);
    if(p>=1) {
      this.running=false;this.last=null;const complete=this.complete;this.complete=null;complete?.();return;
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
    for(const {image,fail} of this.pending.values()) {
      fail(Error('Disposed'));image.removeAttribute('src');
    }
    this.cache.clear();this.pending.clear();
    this.ctx.clearRect(0,0,this.ctx.canvas.width,this.ctx.canvas.height);
  }
}

