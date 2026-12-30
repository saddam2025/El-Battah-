import {defineConfig} from 'vite';
import {cpSync,existsSync,readFileSync,readdirSync} from 'node:fs';
import {resolve,relative,sep} from 'node:path';

// Retain source assets locally, and omit retired prototypes from the static build.
const excluded=[
  'character',
  'character/preview','character/frames','assets/character','assets/environment/moon.svg','assets/environment/bench.png',
  'assets/trees/blue-pine-blossom','assets/trees/frost-willow-blossom',
  'assets/trees/moonlight-blossom','assets/trees/silver-birch-preview','assets/trees/pine.svg'
];
export default defineConfig(()=>{
  let paths;
  const mediaModule='virtual:card-media';
  const resolvedMediaModule='\0'+mediaModule;
  return {
  esbuild:{jsx:'automatic',jsxImportSource:'react'},
  build:{copyPublicDir:false},
  plugins:[{
    name:'embedded-card-media',
    configResolved(config) {paths={public:config.publicDir,out:resolve(config.root,config.build.outDir)};},
    resolveId(id) {if(id===mediaModule) return resolvedMediaModule;},
    load(id) {
      if(id!==resolvedMediaModule) return;
      const media={};
      for(const [folder,type] of [['assets/photos','image/jpeg'],['assets/emoji/apple/64','image/png']]) {
        const dir=resolve(paths.public,folder);
        for(const name of readdirSync(dir)) {
          if(!/\.(jpg|png)$/i.test(name)) continue;
          media['/'+folder+'/'+name]='data:'+type+';base64,'+readFileSync(resolve(dir,name)).toString('base64');
        }
      }
      return 'export default '+JSON.stringify(media);
    }
  },{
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
