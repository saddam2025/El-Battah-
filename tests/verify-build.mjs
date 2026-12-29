import {readFile,readdir,stat,access} from 'node:fs/promises';
import {join} from 'node:path';
import {auditAssets} from './asset-audit.js';
await auditAssets('dist');
async function files(dir) {
  const entries=await readdir(dir,{withFileTypes:true});
  return (await Promise.all(entries.map(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]))).flat();
}
const manifest=JSON.parse(await readFile('dist/character/manifest.json','utf8'));
if(manifest.status!=='approved' || manifest.frameCount!==238) throw Error('Invalid production manifest');
for(const path of ['dist/character/preview','dist/character/v1']) {
  try {await access(path);throw Error('Retired frames shipped: '+path);}
  catch(e) {if(e.code!=='ENOENT') throw e;}
}
const size=async paths=>(await Promise.all(paths.map(p=>stat(p)))).reduce((n,s)=>n+s.size,0);
const all=await files('dist');
console.log(JSON.stringify({files:all.length,totalBytes:await size(all),
  videoBytes:await size(['dist'+manifest.video]),mobileVideoBytes:await size(['dist'+manifest.mobileVideo]),
  stillBytes:await size(['dist'+manifest.still]),
  sourceFrames:manifest.frameCount},null,2));
