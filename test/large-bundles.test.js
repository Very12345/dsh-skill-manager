import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {tmpdir} from 'node:os';
import {SkillManager} from '../src/manager.js';import {readTree,LIMITS} from '../src/files.js';import {readZip,exportZip} from '../src/archive.js';
const md=Buffer.from('---\nname: large-bundle\ndescription: A legitimate asset-heavy skill\n---\nKeep complete assets.');
test('asset-heavy skill exceeds old file/byte caps but keeps all resources through preview, installation and ZIP round trip',async t=>{
 const root=await fs.mkdtemp(path.join(tmpdir(),'dsh-large-skill-')),source=path.join(root,'source'),manager=new SkillManager({home:path.join(root,'home')});await manager.init();t.after(async()=>{await manager.dispose();await fs.rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:100});});await fs.mkdir(path.join(source,'icons'),{recursive:true});await fs.writeFile(path.join(source,'SKILL.md'),md);
 for(let start=0;start<3005;start+=50)await Promise.all(Array.from({length:Math.min(50,3005-start)},(_,i)=>fs.writeFile(path.join(source,'icons/icon-'+(start+i)+'.svg'),'<svg/>')));
 for(const name of ['asset-a.bin','asset-b.bin']){const handle=await fs.open(path.join(source,name),'w');try{await handle.truncate(33*1024*1024);}finally{await handle.close();}}
 const plan=await manager.prepare({kind:'local',path:source});assert.equal(plan.items[0].files,3008);assert.ok(plan.items[0].bytes>64*1024*1024);assert.deepEqual(await fs.readdir(manager.root),[]);await manager.commit(plan.token,[{key:plan.items[0].key,action:'install'}]);const entry=(await manager.catalog()).entries[0];assert.equal(entry.modified,false);assert.equal(await fs.readFile(path.join(manager.root,'large-bundle/icons/icon-3004.svg'),'utf8'),'<svg/>');assert.equal((await fs.stat(path.join(manager.root,'large-bundle/asset-b.bin'))).size,33*1024*1024);
 const exported=await manager.export(entry.id),files=readZip(exported.bytes);assert.equal(files.size,3008);assert.equal(files.get('asset-a.bin').length,33*1024*1024);assert.deepEqual(files.get('SKILL.md'),md);
});
test('large-file errors identify the path and actual cap, and cancellation still stops directory reading',async t=>{
 const root=await fs.mkdtemp(path.join(tmpdir(),'dsh-large-boundary-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));const target=path.join(root,'oversized.bin'),handle=await fs.open(target,'w');try{await handle.truncate(LIMITS.file+1);}finally{await handle.close();}await assert.rejects(readTree(root),error=>/单文件/.test(error.message)&&error.message.includes('64 MiB')&&error.message.includes('oversized.bin'));const controller=new AbortController();controller.abort();await assert.rejects(readTree(root,{signal:controller.signal}),/aborted/);
});
test('ZIP still rejects declared file counts above the expanded cap before unpacking',()=>{
 const bytes=exportZip(new Map([['SKILL.md',md]])),end=bytes.length-22;bytes.writeUInt16LE(LIMITS.files+1,end+10);assert.throws(()=>readZip(bytes),/过多文件/);
});
