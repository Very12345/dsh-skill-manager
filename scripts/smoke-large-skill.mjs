/** Verify a real asset-heavy skill in an isolated DSH library, never user skills. */
import fs from 'node:fs/promises';import path from 'node:path';import {tmpdir} from 'node:os';import assert from 'node:assert/strict';import {SkillManager} from '../src/manager.js';
const root=await fs.mkdtemp(path.join(tmpdir(),'dsh-heavy-skill-')),manager=new SkillManager({home:path.join(root,'home')});
try{
 await manager.init();const local=process.argv.indexOf('--local'),source=local>=0?{kind:'local',path:process.argv[local+1]}:{kind:'github',url:'hugohe3/ppt-master',subdir:'skills/ppt-master'};
 const plan=await manager.prepare(source);assert.equal(plan.items.length,1);assert.equal(plan.items[0].name,'ppt-master');assert.ok(plan.items[0].files>3000);assert.ok(plan.items[0].bytes>64*1024*1024);assert.equal(plan.items[0].diagnostics.length,0);assert.deepEqual(await fs.readdir(manager.root),[]);
 await manager.commit(plan.token,[{key:plan.items[0].key,action:'install'}]);const entry=(await manager.catalog()).entries[0];assert.equal(entry.modified,false);const detail=await manager.detail(entry.id);assert.equal(detail.files.length,plan.items[0].files);assert.ok(detail.files.some(file=>file.name.startsWith('templates/')));assert.ok(detail.files.some(file=>file.name.startsWith('references/')));
 console.log('Real PPT Master '+source.kind+' preview and complete isolated installation PASS: '+plan.items[0].files+' files, '+(plan.items[0].bytes/1048576).toFixed(2)+' MiB'+(entry.source.commit?', commit '+entry.source.commit.slice(0,8):''));
}finally{await manager.dispose();await fs.rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:100});}
