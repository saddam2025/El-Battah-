import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import React from 'react';
import {renderToString} from 'react-dom/server';
import {content} from '../src/data/content.js';

test('App renders the welcome screen and winter world without runtime reference errors',async()=>{
  const previousWindow=globalThis.window;
  globalThis.window={innerWidth:640,innerHeight:865};
  let server;
  try {
    // Middleware mode transforms the real application without opening a port or browser.
    server=await createServer({
      server:{middlewareMode:true,hmr:false},
      appType:'custom',
      optimizeDeps:{noDiscovery:true,include:[]}
    });
    const {default:App}=await server.ssrLoadModule('/src/App.jsx');
    const html=renderToString(React.createElement(App));
    assert.ok(html.includes(content.ui.welcomeTitle),'welcome title is rendered');
    assert.ok(html.includes(content.ui.start),'start button is rendered');
    assert.ok(html.includes('winter-world'),'world is rendered');
    assert.ok(html.includes('depth-scenery'),'depth scene is rendered');
    assert.ok(html.includes(content.paths.scooter),'scooter view is rendered');
    assert.ok(!html.includes('<video'),'retired cat video is not mounted');
    assert.ok(html.includes(content.paths.ambient),'ambient audio element is rendered');
    for(const tree of content.trees) assert.ok(html.includes(tree.label),'tree is rendered: '+tree.id);
    for(const base of content.paths.blossoms)
      for(const layer of ['canopy-back','wood','canopy-middle','canopy-front','petals'])
        assert.ok(html.includes('src="'+base+layer+'-mobile.webp"'),'Tree layer has a real fallback image');
  } finally {
    await server?.close();
    if(previousWindow===undefined) delete globalThis.window;
    else globalThis.window=previousWindow;
  }
});
