import {defineConfig} from 'vite';
import {cpSync,existsSync} from 'node:fs';
import {resolve,relative,sep} from 'node:path';

// Retain source assets locally, and omit retired prototypes from the static build.
const excluded=[
  'character/v1',
  'character/preview','character/frames','assets/character','assets/environment/moon.svg','assets/environment/bench.png',
  'assets/trees/blue-pine-blossom','assets/trees/frost-willow-blossom',
  'assets/trees/moonlight-blossom','assets/trees/silver-birch-preview','assets/trees/pine.svg'
];
export default defineConfig(()=>{
  let paths;
  return {
  esbuild:{jsx:'automatic',jsxImportSource:'react'},
  build:{copyPublicDir:false},
  plugins:[{
    name:'copy-production-public-assets',apply:'build',
    configResolved(config) {paths={public:config.publicDir,out:resolve(config.root,config.build.outDir)};},
    writeBundle() {
      const {public:publicDir,out}=paths;
      if(!publicDir || !existsSync(publicDir)) return;
      cpSync(publicDir,out,{recursive:true,filter:src=>{
        const path=relative(publicDir,src).split(sep).join('/');
        return !path.endsWith('.gitkeep') && !excluded.some(p=>path===p || path.startsWith(p+'/'));
      }});
    }
  }]
  };
});
