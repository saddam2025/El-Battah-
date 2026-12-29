import test from 'node:test';
import assert from 'node:assert/strict';
import {auditAssets} from './asset-audit.js';
test('production asset references exist with exact case and are tracked and unignored',async()=>{
  assert.ok(await auditAssets('public',{git:true})>238);
});
