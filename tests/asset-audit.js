import {readFile,readdir} from 'node:fs/promises';
import {execFileSync,spawnSync} from 'node:child_process';
import {content} from '../src/data/content.js';

export async function auditAssets(root,{git=false}={}) {
  const manifest=JSON.parse(await readFile(root+content.paths.characterManifest,'utf8'));
  const paths=[content.paths.characterManifest,manifest.video,manifest.mobileVideo,manifest.still,content.paths.ambient,content.paths.stopBench,
    ...content.paths.forest,...[content.paths.voice,content.paths.memoryPhoto,content.paths.finalPhoto].filter(Boolean)];
  for(const base of content.paths.blossoms)
    for(const layer of ['canopy-back','wood','canopy-middle','canopy-front','petals'])
      for(const suffix of ['','-mobile']) paths.push(base+layer+suffix+'.webp');
  const tracked=git?new Set(execFileSync('git',['ls-files','-z'],{encoding:'utf8',maxBuffer:20e6}).split('\0')):null;
  const ignored=git?new Set(spawnSync('git',['check-ignore','--no-index','--stdin'],{
    input:paths.map(p=>'public'+p).join('\n')+'\n',encoding:'utf8',maxBuffer:20e6
  }).stdout.split(/\r?\n/)):null;
  for(const path of paths) {
    if(!path.startsWith('/') || path.includes('..')) throw Error('Invalid asset path '+path);
    let dir=root;
    for(const part of path.slice(1).split('/')) {
      const entries=await readdir(dir);
      if(!entries.includes(part)) throw Error('Missing or wrong case: '+dir+'/'+part);
      dir+='/'+part;
    }
    if(git && (!tracked.has('public'+path) || ignored.has('public'+path)))
      throw Error('Untracked or ignored: public'+path);
  }
  return paths.length;
}
