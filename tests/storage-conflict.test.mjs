import test from 'node:test';
import assert from 'node:assert/strict';
import {indexedDB} from 'fake-indexeddb';
globalThis.indexedDB=indexedDB;
const a=await import('../dist/storage.js?writer=a'),b=await import('../dist/storage.js?writer=b');
test('a stale tab cannot overwrite another tab and failed restore stays atomic',async()=>{await a.get('data','state');await b.get('data','state');await a.put('data','state',{name:'latest'});await assert.rejects(()=>b.commit({name:'stale'},[['orphan',new Blob(['data'])]]),/Another tab/);assert.equal(await b.get('files','orphan'),undefined);assert.deepEqual(await b.get('data','state'),{name:'latest'});await b.put('data','state',{name:'merged'});assert.deepEqual(await a.get('data','state'),{name:'merged'});});
