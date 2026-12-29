import {StackedRenderer} from './StackedRenderer.js';
import {frameStart,frameEnd,clipLength,timelineLength} from './videoTimeline.js';

export class VideoPlayer {
  constructor(video,canvas,onVisual) {
    this.video=video;this.canvas=canvas;this.onVisual=onVisual;
    this.job=null;this.token=0;this.raf=0;this.vfc=0;this.failed=false;this.dead=false;
    this.visible=false;this.startTimer=0;
    this.lastVideoFrame=-1;this.lastCallback=performance.now();
    try {this.renderer=new StackedRenderer(canvas,video);} catch {this.failed=true;}
    this.onData=()=>this.draw();
    this.onError=()=>this.fallback();
    this.onLost=e=>{e.preventDefault();this.fallback();};
    video.addEventListener('seeked',this.onData);
    video.addEventListener('loadeddata',this.onData);
    video.addEventListener('error',this.onError);
    canvas.addEventListener('webglcontextlost',this.onLost);
    if(this.renderer && video.requestVideoFrameCallback) this.scheduleVideo();
    if(video.error) this.fallback();
  }
  draw(time=this.video.currentTime) {
    if(this.dead || this.failed || this.video.seeking) return;
    const frame=Math.floor(time*30+.01);
    if(frame===this.lastVideoFrame) return;
    try {
      if(this.renderer.draw()) {
        this.lastVideoFrame=frame;
        if(!this.visible) {this.visible=true;this.onVisual(true);}
      }
    } catch {this.fallback();}
  }
  scheduleVideo() {
    if(this.dead || this.failed) return;
    this.vfc=this.video.requestVideoFrameCallback((now,metadata)=>{
      this.lastCallback=now;this.draw(metadata.mediaTime);this.scheduleVideo();
    });
  }
  fallback() {
    if(this.dead || this.failed) return;
    this.failed=true;clearTimeout(this.startTimer);this.visible=false;this.onVisual(false);this.video.pause();
    if(this.job) {
      if(this.job.loop) {this.cancel();return;}
      this.job.clock=performance.now()-this.job.elapsed*1000;
      this.job.fallback=true;
    }
  }
  // Must be called synchronously from the welcome button's tap.
  unlock({shortIdle=false}={}) {
    if(this.failed || this.dead) return;
    const token=this.token;
    this.video.muted=true;
    let promise;
    try {promise=this.video.play();} catch {this.fallback();return;}
    this.startTimer=setTimeout(()=>{if(token===this.token) this.fallback();},10000);
    Promise.resolve(promise).then(()=>{
      if(token!==this.token) return;
      clearTimeout(this.startTimer);
      if(this.dead || this.failed || this.job) return;
      // A single idle pass avoids continuous video decoding while a phone is waiting.
      this.run([[1,33]],{loop:!shortIdle});
    }).catch(()=>{if(token===this.token) this.fallback();});
  }
  cancel() {
    this.token++;cancelAnimationFrame(this.raf);clearTimeout(this.startTimer);this.video.pause();this.job=null;
  }
  run(ranges,{loop=false,onProgress=()=>{},onComplete=()=>{}}={}) {
    this.cancel();
    const token=this.token;
    this.job={ranges,loop,onProgress,onComplete,index:0,elapsed:0,
      fallback:this.failed,clock:performance.now(),token};
    if(this.failed) this.raf=requestAnimationFrame(this.tick);
    else this.seekPlay(frameStart(ranges[0][0]),token);
  }
  seekPlay(time,token) {
    const video=this.video;
    // A seek retains the previous canvas until the new frame is available.
    try {
      video.currentTime=time+.001;
      const play=video.play();
      this.startTimer=setTimeout(()=>{
        if(token===this.token) {this.fallback();this.raf=requestAnimationFrame(this.tick);}
      },10000);
      Promise.resolve(play).then(()=>{
        clearTimeout(this.startTimer);
        if(this.dead || token!==this.token) return;
        cancelAnimationFrame(this.raf);this.raf=requestAnimationFrame(this.tick);
      }).catch(()=>{if(token===this.token) {this.fallback();this.raf=requestAnimationFrame(this.tick);}});
    } catch {
      this.fallback();this.raf=requestAnimationFrame(this.tick);
    }
  }
  tick=now=>{
    const j=this.job;
    if(!j || this.dead) return;
    const range=j.ranges[j.index],prefix=j.ranges.slice(0,j.index).reduce((n,r)=>n+clipLength(r),0);
    const start=frameStart(range[0]),end=frameEnd(range[1]);
    if(j.fallback) {
      j.elapsed=Math.min(timelineLength(j.ranges),(now-j.clock)/1000);
      if(j.elapsed>=prefix+clipLength(range)) {this.next();return;}
    } else {
      // rAF also controls boundaries on browsers without video-frame callbacks.
      // Some mobile browsers suspend callbacks for off-screen video elements.
      if(!this.video.requestVideoFrameCallback || now-this.lastCallback>120) this.draw();
      const t=this.video.currentTime;
      if(j.lastTime!==t) {j.lastTime=t;j.lastAdvance=now;}
      else if(now-(j.lastAdvance ?? now)>10000) {this.fallback();this.raf=requestAnimationFrame(this.tick);return;}
      j.elapsed=prefix+Math.max(0,Math.min(end-start,t-start));
      if(t>=end-.008 || this.video.ended) {this.next();return;}
    }
    // The source is 30 fps. Do not repaint the entire world at 60/120 Hz.
    const progressFrame=j.index*1000+Math.floor(j.elapsed*30);
    if(progressFrame!==j.lastProgressFrame) {
      j.lastProgressFrame=progressFrame;
      j.onProgress(Math.min(1,j.elapsed/timelineLength(j.ranges)));
    }
    this.raf=requestAnimationFrame(this.tick);
  };
  next() {
    const j=this.job;if(!j) return;
    if(j.index+1<j.ranges.length) {
      j.index++;
      if(j.fallback) this.raf=requestAnimationFrame(this.tick);
      else this.seekPlay(frameStart(j.ranges[j.index][0]),j.token);
    } else if(j.loop) {
      j.index=0;j.elapsed=0;j.clock=performance.now();
      if(j.fallback) this.raf=requestAnimationFrame(this.tick);
      else this.seekPlay(frameStart(j.ranges[0][0]),j.token);
    } else {
      const last=j.ranges.at(-1)[1],complete=j.onComplete;
      j.onProgress(1);this.hold(last);complete();
    }
  }
  hold(frame) {
    this.cancel();
    if(this.failed) return;
    if(this.video.currentTime>=frameStart(frame) && this.video.currentTime<frameEnd(frame)) return;
    try {
      this.video.currentTime=(frameStart(frame)+frameEnd(frame))/2;
      // A paused seek emits seeked, which draws the held frame.
    } catch {this.fallback();}
  }
  destroy() {
    this.dead=true;this.cancel();
    if(this.vfc && this.video.cancelVideoFrameCallback) this.video.cancelVideoFrameCallback(this.vfc);
    this.video.removeEventListener('seeked',this.onData);
    this.video.removeEventListener('loadeddata',this.onData);
    this.video.removeEventListener('error',this.onError);
    this.canvas.removeEventListener('webglcontextlost',this.onLost);
    this.renderer?.destroy();
  }
}
