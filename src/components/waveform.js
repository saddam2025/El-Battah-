export function waveformPeaks(channels,count=96) {
  if(!channels.length || !channels[0].length) return [];
  const length=channels[0].length,peaks=[];
  for(let i=0;i<count;i++) {
    const start=Math.floor(i*length/count),end=Math.max(start+1,Math.floor((i+1)*length/count));
    let peak=0;
    for(const channel of channels)
      for(let j=start;j<Math.min(end,channel.length);j++) peak=Math.max(peak,Math.abs(channel[j]));
    peaks.push(peak);
  }
  const max=Math.max(...peaks,1e-6);
  return peaks.map(p=>p/max);
}
