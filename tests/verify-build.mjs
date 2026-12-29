import {readFile,readdir,stat,access} from 'node:fs/promises';
import {join} from 'node:path';
import {auditAssets} from './asset-audit.js';
await auditAssets('dist');
async function files(dir) {
  const entries=await readdir(dir,{withFileTypes:true});
  return (await Promise.all(entries.map(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]))).flat();
}
const manifest=JSON.parse(await readFile('dist/character/manifest.json','utf8'));
if(manifest.status!=='approved' || manifest.frames.length!==238) throw Error('Invalid production manifest');
for(const frame of manifest.frames) await access(join('dist',frame.slice(1)));
try {await access('dist/character/preview');throw Error('Preview assets shipped');}
catch(e) {if(e.code!=='ENOENT') throw e;}
const size=async paths=>(await Promise.all(paths.map(p=>stat(p)))).reduce((n,s)=>n+s.size,0);
const all=await files('dist');
console.log(JSON.stringify({files:all.length,totalBytes:await size(all),characterFrameBytes:await size(manifest.frames.map(p=>join('dist',p.slice(1)))),frames:manifest.frames.length},null,2));
