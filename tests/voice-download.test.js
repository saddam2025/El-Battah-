import test from 'node:test';
import assert from 'node:assert/strict';
import {downloadVoice,subscribeToVoiceDownload,voiceDownloadSnapshot} from '../src/data/voiceDownload.js';

test('voice download reports progress and shares one fully loaded URL',async()=>{
  const originalFetch=globalThis.fetch;
  let requests=0;
  globalThis.fetch=async()=>{
    requests++;
    return new Response(new ReadableStream({start(controller){
      controller.enqueue(new Uint8Array([1,2]));
      controller.enqueue(new Uint8Array([3,4]));
      controller.close();
    }}),{headers:{'content-type':'audio/mpeg','content-length':'4'}});
  };
  const states=[];
  const unsubscribe=subscribeToVoiceDownload('/test-voice.mp3',state=>states.push(state));
  try {
    const [first,second]=await Promise.all([downloadVoice('/test-voice.mp3'),downloadVoice('/test-voice.mp3')]);
    assert.equal(requests,1);
    assert.equal(first,second);
    assert.ok(states.some(state=>state.status==='loading' && state.loaded===2));
    assert.equal(voiceDownloadSnapshot('/test-voice.mp3').status,'ready');
    assert.equal((await (await originalFetch(first)).arrayBuffer()).byteLength,4);
    URL.revokeObjectURL(first);
  } finally {unsubscribe();globalThis.fetch=originalFetch;}
});

test('a failed voice download can be retried',async()=>{
  const originalFetch=globalThis.fetch;
  let requests=0;
  globalThis.fetch=async()=>++requests===1 ? new Response('',{status:503}) :
    new Response(new Uint8Array([1,2,3]),{headers:{'content-type':'audio/mpeg'}});
  try {
    assert.equal(await downloadVoice('/retry-voice.mp3'),null);
    assert.equal(voiceDownloadSnapshot('/retry-voice.mp3').status,'error');
    const url=await downloadVoice('/retry-voice.mp3',{retry:true});
    assert.equal(voiceDownloadSnapshot('/retry-voice.mp3').status,'ready');
    assert.equal(requests,2);
    URL.revokeObjectURL(url);
  } finally {globalThis.fetch=originalFetch;}
});
