import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';

const input=process.argv[2] || 'public/audio/my_voice.mp3';
const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','json',input],{encoding:'utf8'}));
const samples=execFileSync('ffmpeg',['-v','error','-i',input,'-vn','-ac','1','-ar','8000','-f','f32le','pipe:1'],{maxBuffer:64*1024*1024});
const count=Math.floor(samples.length/4),bars=36;
const peaks=Array.from({length:bars},(_,bar)=>{
  const start=Math.floor(bar*count/bars),end=Math.floor((bar+1)*count/bars);
  let sum=0;
  for(let i=start;i<end;i++) sum+=samples.readFloatLE(i*4)**2;
  return Math.sqrt(sum/Math.max(1,end-start));
});
const max=Math.max(...peaks,1e-9);
writeFileSync('src/data/voiceWaveform.json',JSON.stringify({
  duration:Number(info.format.duration),peaks:peaks.map(p=>Number(Math.max(.12,p/max).toFixed(4)))
},null,2)+'\n');
