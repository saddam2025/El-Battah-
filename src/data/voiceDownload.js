const entries=new Map();
const idle={status:'idle',loaded:0,total:0,url:null};

function entryFor(src) {
  if(!entries.has(src)) entries.set(src,{snapshot:idle,listeners:new Set(),promise:null});
  return entries.get(src);
}

export function voiceDownloadSnapshot(src) {
  return src ? entryFor(src).snapshot : idle;
}

export function subscribeToVoiceDownload(src,listener) {
  if(!src) return ()=>{};
  const entry=entryFor(src);
  entry.listeners.add(listener);
  return ()=>entry.listeners.delete(listener);
}

export function downloadVoice(src,{retry=false}={}) {
  if(!src) return Promise.resolve(null);
  const entry=entryFor(src);
  if(entry.promise && !retry) return entry.promise;
  if(entry.snapshot.url) URL.revokeObjectURL(entry.snapshot.url);
  function publish(snapshot) {
    entry.snapshot=snapshot;
    for(const listener of entry.listeners) listener(snapshot);
  }
  publish({status:'loading',loaded:0,total:0,url:null});
  entry.promise=(async()=>{
    try {
      const response=await fetch(src,{cache:retry?'reload':'default'});
      if(!response.ok || response.headers.get('content-type')?.includes('text/html')) throw Error('Audio unavailable');
      const total=Number(response.headers.get('content-length')) || 0;
      let blob;
      if(response.body?.getReader) {
        const reader=response.body.getReader(),chunks=[];
        let loaded=0;
        for(;;) {
          const {done,value}=await reader.read();
          if(done) break;
          chunks.push(value);loaded+=value.byteLength;
          publish({status:'loading',loaded,total,url:null});
        }
        blob=new Blob(chunks,{type:'audio/mpeg'});
      } else {
        blob=await response.blob();
      }
      if(!blob.size) throw Error('Empty audio');
      const url=URL.createObjectURL(blob);
      publish({status:'ready',loaded:blob.size,total:blob.size,url});
      return url;
    } catch {
      publish({status:'error',loaded:0,total:0,url:null});
      return null;
    }
  })();
  return entry.promise;
}
