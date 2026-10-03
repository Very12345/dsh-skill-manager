import fs from 'node:fs/promises';import path from 'node:path';import {homedir} from 'node:os';import {randomUUID} from 'node:crypto';
import {canonical,discover,fingerprint,hash,inside,manifest,plainRoot,readTree,renameSkill,safeRelative,skillInfo,validName,writeTree,mergeUpdate} from './files.js';
import {loadSource} from './sources.js';import {exportZip} from './archive.js';
import {SkillDiscovery} from './discovery.js';
const missing=error=>{if(error.code==='ENOENT')return null;throw error;};
const leaf=value=>{const name=safeRelative(value);if(name.includes('/'))throw new Error('技能目标路径无效');return name;};
export class SkillManager {
 constructor({home=process.env.DSH_HOME||path.join(homedir(),'.dsh'),registry,sourceLoader=loadSource,discovery}={}){
  this.home=path.resolve(home);this.root=path.join(this.home,'skills');this.data=path.join(this.home,'very12345-skill-manager');this.registry=registry;this.sourceLoader=sourceLoader;this.plans=new Map();this.closed=false;this.cancel=new AbortController();
  this.discovery=discovery||new SkillDiscovery({data:this.data});
 }
 async init(){await plainRoot(this.root);await plainRoot(this.data);for(const name of ['staging','history'])await plainRoot(path.join(this.data,name));const deadline=Date.now()+2500;for(;;){try{await this.lock(async()=>{});break;}catch(error){if(!error.message.includes('另一个技能管理操作')||Date.now()>deadline)throw error;await new Promise(resolve=>setTimeout(resolve,30));}}}
 async load(){const data=await fs.readFile(path.join(this.data,'state.json'),'utf8').catch(missing);this.state=data?JSON.parse(data):{version:1,entries:[],operations:[]};if(this.state.version!==1||!Array.isArray(this.state.entries)||!Array.isArray(this.state.operations))throw new Error('技能管理状态文件损坏');return this.state;}
 async save(){const target=path.join(this.data,'state.json'),temp=target+'.'+randomUUID()+'.tmp';await fs.writeFile(temp,JSON.stringify(this.state,null,2)+'\n',{mode:0o600});await fs.rename(temp,target);}
 async lock(fn){
  await plainRoot(this.root);await plainRoot(this.data);
  const directory=inside(this.data,path.join(this.data,'write.lock'));
  try{await fs.mkdir(directory);}catch(error){if(error.code!=='EEXIST')throw error;if((await fs.lstat(directory)).isSymbolicLink())throw new Error('事务锁不能是链接');const raw=await fs.readFile(path.join(directory,'owner.json'),'utf8').catch(missing);let alive=true;if(raw){const owner=JSON.parse(raw);try{process.kill(owner.pid,0);}catch(error){if(error.code==='ESRCH')alive=false;}}else alive=Date.now()-(await fs.stat(directory)).mtimeMs<10000;if(alive)throw new Error('另一个技能管理操作正在执行，请稍后再试');await fs.rm(directory,{recursive:true});await fs.mkdir(directory);}
  await fs.writeFile(path.join(directory,'owner.tmp'),JSON.stringify({pid:process.pid}));await fs.rename(path.join(directory,'owner.tmp'),path.join(directory,'owner.json'));
  try{await this.load();await this.recover();return await fn();}finally{await fs.rm(inside(this.data,directory),{recursive:true,force:true});}
 }
 target(name){return inside(this.root,path.join(this.root,leaf(name)));}
 async disk(name){const target=this.target(name),info=await fs.lstat(target).catch(missing);if(!info)return null;if(info.isSymbolicLink())throw new Error('技能目标不能是符号链接');if(info.isFile())return new Map([[name,await fs.readFile(target)]]);return await readTree(target,{exclude:new Set()});}
 async userSkills(){
  const result=[];
  for(const item of await fs.readdir(this.root,{withFileTypes:true})){
   if(item.name.startsWith('.'))continue;
   const target=this.target(item.name);if(item.isSymbolicLink()){result.push({relative:item.name,name:item.name,error:'符号链接技能仅显示，不参与写入'});continue;}
   const instruction=item.isDirectory()?path.join(target,'SKILL.md'):item.name.endsWith('.md')?target:null;
   if(!instruction)continue;
   let file=instruction,bytes=await fs.readFile(file).catch(missing),enabled=true;
   if(!bytes&&item.isDirectory()){file=instruction+'.disabled';bytes=await fs.readFile(file).catch(missing);enabled=false;}
   if(!bytes){if(item.isDirectory())result.push({relative:item.name,name:item.name,enabled:false,error:'未找到 SKILL.md'});continue;}
   try{result.push({relative:item.name,path:file,enabled,...skillInfo(bytes,item.isDirectory()?item.name:path.basename(item.name,'.md'))});}catch(error){result.push({relative:item.name,path:file,name:item.name,enabled,error:error.message});}
  }
  return result;
 }
 async catalog(){
  await this.load();const users=await this.userSkills();let native=[],hostError='';try{native=await this.registry?.list()||[];}catch(error){hostError=error.message;}
  const entries=[];
  for(const record of this.state.entries){
   const user=users.find(item=>item.relative===record.directory);let modified=false,error=user?.error||'';
   try{const files=canonical(await this.disk(record.directory)||new Map());modified=JSON.stringify(manifest(files))!==JSON.stringify(record.baseline);}catch(cause){error=cause.message;}
   const active=native.find(item=>item.name===(user?.name||record.name));
   entries.push({...record,description:user?.description||record.description,actualName:user?.name||record.name,enabled:user?.enabled??false,missing:!user,modified,error,diagnostics:user?.diagnostics||[],hostVisible:!!active&&path.resolve(active.path||'')===path.resolve(user?.path||''),invocation:user?{model:user.modelInvocable,user:user.userInvocable}:null});
  }
  return {entries,unmanaged:users.filter(user=>!this.state.entries.some(entry=>entry.directory===user.relative)),native:native.filter(item=>!users.some(user=>user.path===item.path)),hostError,skillRoot:this.root,operations:this.state.operations.slice(-50).reverse().map(({id,kind,label,at,undone})=>({id,kind,label,at,undone}))};
 }
 async prepare(input,signal){
  if(this.closed)throw new Error('技能管理已关闭');if(this.plans.size>=4)throw new Error('请先完成或取消已有的安装预览');await plainRoot(this.root);await plainRoot(this.data);await this.load();const token=randomUUID(),stage=inside(this.data,path.join(this.data,'staging',token));await fs.mkdir(stage);
  try{
   const combined=signal?AbortSignal.any([signal,this.cancel.signal]):this.cancel.signal;
   const {source,files}=await this.sourceLoader(input,stage,this.root,{signal:combined});combined.throwIfAborted();const candidates=discover(files,source.label||source.repo?.split('/')[1]||path.basename(source.path||'skill','.md'));
   if(!candidates.length)throw new Error('来源中未找到有效 SKILL.md 或带 frontmatter 的技能 Markdown');
   const users=await this.userSkills(),items=[];
   for(const item of candidates){const conflicts=users.filter(user=>user.name===item.name||user.relative===item.name);const expected={};for(const conflict of conflicts){if(conflict.error?.includes('符号链接'))throw new Error('同名技能为符号链接，不能覆盖');expected[conflict.relative]=fingerprint(await this.disk(conflict.relative));}items.push({...item,conflicts:conflicts.map(({relative,name})=>({relative,name})),expected});}
   const plan={token,stage,source,items,created:Date.now(),kind:'install'};this.plans.set(token,plan);return this.publicPlan(plan);
  }catch(error){await fs.rm(inside(this.data,stage),{recursive:true,force:true});throw error;}
 }
 plan(token){const plan=this.plans.get(token);if(!plan||Date.now()-plan.created>15*60*1000)throw new Error('安装预览已过期，请重新预览');return plan;}
 publicPlan(plan){return {token:plan.token,kind:plan.kind,source:plan.source,notes:plan.notes||[],items:plan.items.map(item=>({key:item.key,name:item.name,description:item.description,diagnostics:item.diagnostics,warnings:item.warnings,files:item.files.size,bytes:[...item.files.values()].reduce((sum,b)=>sum+b.length,0),conflicts:item.conflicts,changes:item.changes,update:item.record?.id,text:item.files.get('SKILL.md')?.toString('utf8')}))};}
 async prepareUpdate(id,all=false,signal){
  await this.load();const record=this.state.entries.find(item=>item.id===id);if(!record)throw new Error('技能不存在');if(!record.source.path&&record.source.kind!=='github')throw new Error('上传来源请重新导入新版文件，在重名处理中选择替换');
  const same=source=>JSON.stringify([source.kind,source.url||source.path,source.ref||'',source.subdir||'']);
  const records=all?this.state.entries.filter(item=>same(item.source)===same(record.source)):[record];
  const input=record.source.kind==='github'?{...record.source,url:record.source.url}:record.source;
  const preview=await this.prepare(input,signal),plan=this.plan(preview.token),candidates=plan.items,items=[],notes=[];
  try{
   for(const record of records){
    const source=candidates.find(item=>item.itemPath===record.itemPath);if(!source){notes.push(record.name+' 已从来源移除，当前安装保留。');continue;}
    const candidate={...source,name:record.name,key:record.id},disk=await this.disk(record.directory);if(!disk)throw new Error(record.name+' 的安装目录已被移除，请重新安装');
    const local=canonical(disk),remote=renameSkill(candidate.files,record.name),merged=mergeUpdate(record.baseline,local,remote);
    if(!local.has('SKILL.md')&&remote.has('SKILL.md')&&!merged.conflicts.includes('SKILL.md')){merged.conflicts.push('SKILL.md');merged.changes.push({path:'SKILL.md',kind:'added',conflict:true});}
    Object.assign(candidate,{record,enabled:disk.has('SKILL.md')?true:disk.has('SKILL.md.disabled')?false:record.enabled,files:remote,local,merged:merged.files,changes:merged.changes,conflicts:merged.conflicts.map(relative=>({relative,name:relative})),expected:{[record.directory]:fingerprint(disk)}});items.push(candidate);
   }
   if(!items.length)throw new Error(notes.join('；')||'没有可更新的技能');
   plan.kind='update';plan.items=items;plan.notes=notes;return this.publicPlan(plan);
  }catch(error){await this.discard(plan.token);throw error;}
 }
 async discard(token){const plan=this.plans.get(token);if(!plan)return;await plainRoot(this.data);this.plans.delete(token);await fs.rm(inside(this.data,plan.stage),{recursive:true,force:true});}
 async commit(token,decisions){
  const plan=this.plan(token);if(!Array.isArray(decisions)||!decisions.length)throw new Error('请选择要安装的技能');
  return await this.lock(async()=>{
   const users=await this.userSkills(),writes=new Map(),remove=new Set(),records=[];const selected=new Set();
   for(const decision of decisions){
    if(decision.action==='skip')continue;const candidate=plan.items.find(item=>item.key===decision.key);if(!candidate||selected.has(candidate.key))throw new Error('技能选择无效');selected.add(candidate.key);if(candidate.diagnostics.length)throw new Error('请先修复技能格式：'+candidate.diagnostics.join('；'));
    const name=decision.name||candidate.record?.name||candidate.name;if(!validName(name)||writes.has(name))throw new Error('技能名称无效或重复');
    let files=renameSkill(candidate.files,name),enabled=true,id=randomUUID(),baseline=manifest(files);
    if(plan.kind==='update'){
     if(decision.action!=='update'||name!==candidate.record.name)throw new Error('更新操作无效');
     const current=this.state.entries.find(item=>item.id===candidate.record.id);if(!current||JSON.stringify(current)!==JSON.stringify(candidate.record))throw new Error('技能状态已变化，请重新预览');
     id=current.id;enabled=candidate.enabled;files=new Map(candidate.merged);
     for(const conflict of candidate.conflicts){const policy=decision.policies?.[conflict.relative];if(!['local','source'].includes(policy))throw new Error('请为每个冲突文件选择保留本地或使用来源');if(policy==='source'){const bytes=candidate.files.get(conflict.relative);if(bytes)files.set(conflict.relative,bytes);else files.delete(conflict.relative);}}
     remove.add(current.directory);
    }else{
     const overlaps=users.filter(user=>user.name===name||user.relative===name);
     if(overlaps.length&&decision.action!=='replace')throw new Error('同名技能已存在，请选择跳过、改名或替换');
     for(const overlap of overlaps){if(candidate.expected[overlap.relative]===undefined)throw new Error('同名技能在预览后出现，请重新预览');remove.add(overlap.relative);}
     if(!['install','replace','rename'].includes(decision.action))throw new Error('安装操作无效');
    }
    for(const [relative,expected] of Object.entries(candidate.expected)){if(!remove.has(relative))continue;const current=await this.disk(relative);if(!current||fingerprint(current)!==expected)throw new Error('本地文件在预览后被修改，请重新预览');}
    const destination=await this.disk(name);if(destination&&!remove.has(name))throw new Error('目标文件夹已存在，请重新预览并处理重名');
    if(!enabled){files.set('SKILL.md.disabled',files.get('SKILL.md'));files.delete('SKILL.md');}
    if(!files.has('SKILL.md')&&!files.has('SKILL.md.disabled'))throw new Error('更新不能删除技能说明文件');
    const validation=skillInfo(files.get('SKILL.md')||files.get('SKILL.md.disabled'),name);if(validation.diagnostics.length)throw new Error('合并后的技能格式无效：'+validation.diagnostics.join('；'));
    writes.set(name,files);records.push({id,name,directory:name,description:candidate.description,enabled,source:plan.source,itemPath:candidate.itemPath,baseline,installedAt:candidate.record?.installedAt||new Date().toISOString(),updatedAt:new Date().toISOString()});
   }
   if(!records.length)throw new Error('没有选择可安装的技能');
   const beforeRecords=this.state.entries.filter(entry=>remove.has(entry.directory));
   const operation=await this.transaction(writes,remove,beforeRecords,records,plan.kind,records.map(item=>item.name).join('、'));
   await this.discard(token);return {operation,installed:records.map(item=>item.name)};
  });
 }
 async transaction(writes,remove,beforeRecords,afterRecords,kind,label){
  const id=randomUUID(),root=inside(this.data,path.join(this.data,'history',id));await fs.mkdir(path.join(root,'backup'),{recursive:true});await fs.mkdir(path.join(root,'new'));
  const names=[...new Set([...remove,...writes.keys()])],changes=[];
  for(const name of names){leaf(name);const before=await this.disk(name),after=writes.get(name);changes.push({name,before:before?fingerprint(before):null,after:after?fingerprint(after):null});if(after){const next=inside(root,path.join(root,'new',name));if(after.flat)await fs.writeFile(next,after.get(name));else await writeTree(next,after);}}
  const operation={id,kind,label,at:new Date().toISOString(),beforeRecords,afterRecords,changes};
  await fs.writeFile(path.join(root,'operation.json'),JSON.stringify(operation));await fs.writeFile(path.join(this.data,'journal.json'),JSON.stringify(operation),{mode:0o600});
  try{
   for(const change of changes){const current=await this.disk(change.name);if((current?fingerprint(current):null)!==change.before)throw new Error('文件在修改前发生变化');if(current)await fs.rename(this.target(change.name),inside(root,path.join(root,'backup',change.name)));if(change.after)await fs.rename(inside(root,path.join(root,'new',change.name)),this.target(change.name));}
   const old=new Set(beforeRecords.map(item=>item.id));this.state.entries=this.state.entries.filter(item=>!old.has(item.id));this.state.entries.push(...afterRecords);this.state.operations.push(operation);await this.save();await fs.unlink(path.join(this.data,'journal.json'));return id;
  }catch(error){await this.load();await this.recover();throw error;}
 }
 async recover(){
  const file=path.join(this.data,'journal.json'),raw=await fs.readFile(file,'utf8').catch(missing);if(!raw)return;
  const operation=JSON.parse(raw);if(!/^[\da-f-]{36}$/.test(operation.id)||!Array.isArray(operation.changes))throw new Error('事务记录损坏');
  if(this.state.operations.some(item=>item.id===operation.id)){await fs.unlink(file);return;}
  const root=inside(this.data,path.join(this.data,'history',operation.id));
  for(const change of [...operation.changes].reverse()){
   const current=await this.disk(change.name),backup=inside(root,path.join(root,'backup',leaf(change.name))),saved=await fs.lstat(backup).catch(missing);
   if(saved){if(saved.isSymbolicLink())throw new Error('历史备份不能是链接');if(current&&fingerprint(current)!==change.after)throw new Error('未完成操作中的文件又被修改，请保留现场并手动检查历史备份');if(current)await fs.rm(this.target(change.name),{recursive:true,force:true});await fs.rename(backup,this.target(change.name));}
   else if(!change.before&&current){if(fingerprint(current)!==change.after)throw new Error('未完成安装的文件被修改，不能自动回退');await fs.rm(this.target(change.name),{recursive:true,force:true});}
  }
  await fs.unlink(file);
 }
 async toggle(id,enabled){return await this.lock(async()=>{const record=this.state.entries.find(item=>item.id===id);if(!record)throw new Error('技能不存在');const files=canonical(await this.disk(record.directory)||new Map());if(!files.has('SKILL.md'))throw new Error('技能说明文件缺失');if(!enabled){files.set('SKILL.md.disabled',files.get('SKILL.md'));files.delete('SKILL.md');}const next={...record,enabled:!!enabled};await this.transaction(new Map([[record.directory,files]]),new Set([record.directory]),[record],[next],'toggle',record.name);return {};});}
 async remove(id){return await this.lock(async()=>{const record=this.state.entries.find(item=>item.id===id);if(!record)throw new Error('技能不存在');await this.transaction(new Map(),new Set([record.directory]),[record],[],'remove',record.name);return {};});}
 async undo(id){return await this.lock(async()=>{
  const operation=this.state.operations.find(item=>item.id===id);if(!operation||operation.undone)throw new Error('回退记录不可用');const writes=new Map(),remove=new Set();
  for(const change of operation.changes){const current=await this.disk(change.name);if((current?fingerprint(current):null)!==change.after)throw new Error('技能在此操作后又被修改，请先处理后续操作');remove.add(change.name);if(change.before){const backup=inside(this.data,path.join(this.data,'history',operation.id,'backup',leaf(change.name))),info=await fs.lstat(backup);if(info.isSymbolicLink())throw new Error('历史备份不能是链接');const files=info.isFile()?new Map([[change.name,await fs.readFile(backup)]]):await readTree(backup);if(info.isFile())files.flat=true;if(fingerprint(files)!==change.before)throw new Error('历史备份已变化');writes.set(change.name,files);}}
  const current=this.state.entries.filter(item=>operation.afterRecords.some(after=>after.id===item.id));if(JSON.stringify(current)!==JSON.stringify(operation.afterRecords))throw new Error('技能记录在此操作后已变化');
  await this.transaction(writes,remove,current,operation.beforeRecords,'undo','回退 '+operation.label);this.state.operations.find(item=>item.id===id).undone=true;await this.save();return {};
 });}
 async detail(id){await this.load();const record=this.state.entries.find(item=>item.id===id);if(!record)throw new Error('技能不存在');const files=await this.disk(record.directory);if(!files)throw new Error('技能目录不存在');return {record,files:[...files].map(([name,bytes])=>({name,size:bytes.length})),text:(files.get('SKILL.md')||files.get('SKILL.md.disabled'))?.toString('utf8')||''};}
 async export(id){await this.load();const record=this.state.entries.find(item=>item.id===id);if(!record)throw new Error('技能不存在');return {name:record.name+'.zip',bytes:exportZip(canonical(await this.disk(record.directory)))};}
 async comparison(token,key,file){const item=this.plan(token).items.find(item=>item.key===key);if(!item)throw new Error('预览不存在');file=safeRelative(file);const decode=bytes=>bytes&&bytes.length<=1024*1024&&!bytes.includes(0)?bytes.toString('utf8'):null;return {local:decode(item.local?.get(file)),source:decode(item.files.get(file))};}
 async dispose(){this.closed=true;this.cancel.abort();this.discovery.dispose();for(const token of [...this.plans.keys()])await this.discard(token);}
}
