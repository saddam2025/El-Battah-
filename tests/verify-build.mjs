import {readdir,stat,access} from 'node:fs/promises';
import {join} from 'node:path';
import {auditAssets} from './asset-audit.js';
import {content} from '../src/data/content.js';

await auditAssets('dist');
async function files(dir) {
  const entries=await readdir(dir,{withFileTypes:true});
  return (await Promise.all(entries.map(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]))).flat();
}
try {await access('dist/character');throw Error('Retired character assets shipped');}
catch(error) {if(error.code!=='ENOENT') throw error;}
const all=await files('dist');
const totalBytes=(await Promise.all(all.map(p=>stat(p)))).reduce((sum,s)=>sum+s.size,0);
console.log(JSON.stringify({files:all.length,totalBytes,scooterBytes:(await stat('dist'+content.paths.scooter)).size},null,2));
