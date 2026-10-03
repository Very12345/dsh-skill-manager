import fs from 'node:fs/promises';
import path from 'node:path';
import {homedir,tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {execFile} from 'node:child_process';import {promisify} from 'node:util';
import {hash,inside,safeRelative,skillInfo,LIMITS,plainRoot} from './files.js';
import {githubSource} from './sources.js';
import {agentLibraries} from './agent-libraries.js';

export const STORES=[
 {id:'openai',label:'OpenAI / Codex',repo:'openai/skills',prefix:'skills/.curated/'},
 {id:'anthropic',label:'Anthropic / Claude',repo:'anthropics/skills',prefix:'skills/'},
 {id:'copilot',label:'GitHub Copilot',repo:'github/awesome-copilot',prefix:'skills/'},
 {id:'vercel',label:'Vercel',repo:'vercel-labs/agent-skills',prefix:'skills/'},
];
const PAGE=24,TTL=6*60*60*1000;
const execute=promisify(execFile);
const ignored=new Set(['node_modules','.git','cache','__pycache__']);
const text=value=>typeof value==='string'?value.slice(0,6000):'';
export class SkillDiscovery {
 constructor({data,userHome=homedir(),env=process.env,fetcher=fetch,git=execute}={}){this.data=data;this.userHome=userHome;this.env=env;this.fetcher=fetcher;this.git=git;this.memory=new Map();this.cancel=new AbortController();}
 async request(url,signal,json=true){
  const combined=AbortSignal.any([this.cancel.signal,AbortSignal.timeout(20000),...(signal?[signal]:[])]);
  const response=await this.fetcher(url,{headers:{Accept:json?'application/json':'text/plain','User-Agent':'dsh-skill-manager'},signal:combined,redirect:'error'});
  if(!response.ok){const error=new Error(response.status===403||response.status===429?'技能来源限流，请稍后重试（HTTP '+response.status+'）':'技能来源请求失败（HTTP '+response.status+'）');error.status=response.status;throw error;}
  let size=0;const chunks=[];for await(const chunk of response.body){size+=chunk.length;if(size>(json?16*1024*1024:LIMITS.skill))throw new Error('技能来源响应过大');chunks.push(chunk);}const value=Buffer.concat(chunks).toString('utf8');return json?JSON.parse(value):value;
 }
 async cached(key,loader,{refresh=false,signal}={}){
  signal?.throwIfAborted();this.cancel.signal.throwIfAborted();
  const file=this.data&&path.join(this.data,'catalog-cache',hash(key)+'.json');let old=this.memory.get(key);
  if(file){await plainRoot(this.data);await plainRoot(path.dirname(file));}
  if(!old&&file){try{const info=await fs.lstat(file);if(!info.isSymbolicLink()&&info.size<=16*1024*1024)old=JSON.parse(await fs.readFile(file,'utf8'));}catch{}}
  if(old&&Date.now()-old.at<TTL&&!refresh)return {...old,stale:false};
  try{const value=await loader(),result={at:Date.now(),value};signal?.throwIfAborted();this.memory.set(key,result);if(this.memory.size>2500)this.memory.delete(this.memory.keys().next().value);
   if(file){await fs.mkdir(path.dirname(file),{recursive:true});if((await fs.lstat(path.dirname(file))).isSymbolicLink())throw new Error('缓存目录不能是链接');const temp=file+'.'+randomUUID()+'.tmp';await fs.writeFile(temp,JSON.stringify(result));await fs.rename(temp,file);}
   return {...result,stale:false};
  }catch(error){if(signal?.aborted||this.cancel.signal.aborted)throw error;if(old)return {...old,stale:true,error:error.message};throw error;}
 }
 async tree(repo,options={}){
  githubSource(repo);return await this.cached('tree:'+repo,async()=>{
   try{const base='https://api.github.com/repos/'+repo,meta=await this.request(base,options.signal);if(!/^[\w./-]+$/.test(meta.default_branch||''))throw new Error('仓库默认分支无效');
   const commit=await this.request(base+'/commits/'+encodeURIComponent(meta.default_branch),options.signal);if(!/^[a-f0-9]{40}$/.test(commit.sha||''))throw new Error('仓库提交响应无效');
   const result=await this.request(base+'/git/trees/'+commit.sha+'?recursive=1',options.signal);
   if(result.truncated)throw new Error('仓库目录过大，请改用 GitHub 子目录链接');if(!Array.isArray(result.tree)||!/^[a-f0-9]{40}$/.test(result.sha||''))throw new Error('仓库目录响应无效');
   return {branch:meta.default_branch,sha:commit.sha,paths:result.tree.filter(item=>item.type==='blob'&&item.mode!=='120000'&&(item.path.endsWith('/SKILL.md')||item.path==='SKILL.md')).map(item=>safeRelative(item.path))};
   }catch(error){if(![403,429].includes(error.status))throw error;return await this.gitTree(repo,options.signal);}
  },options);
 }
 async gitTree(repo,signal){
  const source=githubSource(repo),parent=this.data?path.join(this.data,'catalog-staging'):tmpdir();if(this.data){await plainRoot(this.data);await plainRoot(parent);}const stage=await fs.mkdtemp(path.join(parent,'skill-index-')),directory=path.join(stage,'repository'),hooks=path.join(stage,'empty-hooks');await fs.mkdir(hooks);
  const combined=AbortSignal.any([this.cancel.signal,...(signal?[signal]:[])]),run=async args=>(await this.git('git',['-c','core.hooksPath='+hooks,'-c','core.fsmonitor=false',...args],{windowsHide:true,timeout:120000,maxBuffer:16*1024*1024,signal:combined,env:{...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'Never'}})).stdout;
  try{await run(['init',directory]);await run(['-C',directory,'fetch','--depth=1','--filter=blob:none','--no-tags',source.url,'HEAD']);const sha=(await run(['-C',directory,'rev-parse','FETCH_HEAD'])).trim();if(!/^[a-f0-9]{40}$/.test(sha))throw new Error('Git 目录提交无效');const output=await run(['-C',directory,'ls-tree','-rz','FETCH_HEAD']);const paths=output.split('\0').filter(Boolean).filter(row=>row.startsWith('100644 blob ')||row.startsWith('100755 blob ')).map(row=>row.slice(row.indexOf('\t')+1)).filter(file=>file==='SKILL.md'||file.endsWith('/SKILL.md')).map(safeRelative);return {branch:sha,sha,paths,transport:'git'};
  }catch(error){if(combined.aborted)throw error;throw new Error('GitHub 接口限流，Git 目录读取也失败；请检查 Git 或稍后重试。');}
  finally{await fs.rm(inside(parent,stage),{recursive:true,force:true,maxRetries:5,retryDelay:100});}
 }
 async info(repo,sha,file,signal){
  return await this.cached('info:'+repo+':'+sha+':'+file,async()=>{const raw=await this.request('https://raw.githubusercontent.com/'+repo+'/'+sha+'/'+file.split('/').map(encodeURIComponent).join('/'),signal,false);const value=skillInfo(Buffer.from(raw),path.posix.basename(path.posix.dirname(file)));return {name:value.name,description:value.description,diagnostics:value.diagnostics};},{signal});
 }
 async community(query,{refresh=false,signal}={}){
  const warnings=[],items=[];
   const result=await this.cached('search:'+query,()=>this.request('https://skills.sh/api/search?'+new URLSearchParams({q:query,limit:'50'}),signal),{refresh,signal});const updatedAt=result.at;if(result.stale)warnings.push('网络暂不可用，显示上次搜索缓存：'+result.error);
   if(!Array.isArray(result.value.skills))throw new Error('社区搜索响应无效');
   for(const item of result.value.skills){try{const repo=githubSource(item.source).repo,slug=text(item.skillId||item.id?.split('/').pop());if(!slug||slug.includes('/'))continue;items.push({id:repo+'/'+slug,name:text(item.name)||slug,description:'社区技能 · 安装前可查看完整内容',repo,label:'skills.sh',installs:Number(item.installs)||0,selection:{kind:'community',repo,slug},url:'https://skills.sh/'+repo+'/'+encodeURIComponent(slug)});}catch{warnings.push('已跳过一个非 GitHub 来源，可到 skills.sh 查看。');}}
  return {items,warnings,updatedAt};
 }
 async store({provider='all',query='',page=0,refresh=false}={},signal){
  query=text(query).trim().slice(0,160);page=Number(page);if(!Number.isInteger(page)||page<0||page>10000)throw new Error('页码无效');
  const warnings=[];let items=[],updatedAt=Date.now();
  if(provider==='community'){
   if(query.length<2)return {providers:STORES,items:[],total:0,page:0,hasMore:false,warnings:[],hint:'输入至少两个字符，搜索 skills.sh 社区技能。'};
   const community=await this.community(query,{refresh,signal});items=community.items;warnings.push(...community.warnings);updatedAt=community.updatedAt;
  }else{
   const providers=provider==='all'?STORES:STORES.filter(item=>item.id===provider);if(!providers.length)throw new Error('技能商店来源无效');
   const results=await Promise.allSettled(providers.map(async source=>({source,result:await this.tree(source.repo,{refresh,signal})})));
   for(let i=0;i<results.length;i++){const row=results[i];if(row.status==='rejected'){if(signal?.aborted)throw row.reason;warnings.push(providers[i].label+'：'+row.reason.message);continue;}const {source,result}=row.value;updatedAt=Math.min(updatedAt,result.at);if(result.stale)warnings.push(source.label+' 使用缓存：'+result.error);
    for(const file of result.value.paths.filter(file=>file.startsWith(source.prefix))){const dir=path.posix.dirname(file),name=path.posix.basename(dir);items.push({id:source.repo+':'+file,name,description:'',repo:source.repo,label:source.label,path:dir,sha:result.value.sha,selection:{kind:'catalog',provider:source.id,path:file},url:'https://github.com/'+source.repo+'/tree/'+encodeURIComponent(result.value.branch)+'/'+dir});}
   }
   const q=query.toLowerCase();items=items.filter(item=>(item.name+' '+item.repo+' '+item.label+' '+item.path).toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
   if(provider==='all'&&query.length>=2){try{const community=await this.community(query,{refresh,signal});warnings.push(...community.warnings);updatedAt=Math.min(updatedAt,community.updatedAt);const seen=new Set();items=[...community.items,...items].filter(item=>{const key=item.repo+'|'+item.name;if(seen.has(key))return false;seen.add(key);return true;});}catch(error){if(signal?.aborted)throw error;warnings.push('skills.sh 社区搜索暂不可用：'+error.message);}}

  }
  const total=items.length,visible=items.slice(page*PAGE,(page+1)*PAGE);
  // Only read manifests for the displayed page, never download executable resources to browse.
  if(provider!=='community')for(let start=0;start<visible.length;start+=6)await Promise.all(visible.slice(start,start+6).map(async item=>{if(item.selection.kind!=='catalog')return;try{const info=await this.info(item.repo,item.sha,item.selection.path,signal);Object.assign(item,info.value);}catch(error){if(signal?.aborted)throw error;item.description='描述暂不可读；仍可读取安装预览。';}}));
  return {providers:STORES,items:visible,total,page,hasMore:(page+1)*PAGE<total,warnings:[...new Set(warnings)],updatedAt};
 }
 async remoteSource(selection,signal){
  if(selection?.kind==='catalog'){const source=STORES.find(item=>item.id===selection.provider);if(!source)throw new Error('来源无效');const file=safeRelative(selection.path);if(!file.startsWith(source.prefix))throw new Error('技能目录不属于所选来源');const tree=await this.tree(source.repo,{signal});if(!tree.value.paths.includes(file))throw new Error('技能已从来源移除，请刷新商店');return {kind:'github',url:source.repo,subdir:path.posix.dirname(file)==='.'?'':path.posix.dirname(file)};}
  if(selection?.kind!=='community')throw new Error('技能选择无效');const repo=githubSource(selection.repo).repo,slug=text(selection.slug);const tree=await this.tree(repo,{signal});let matches=tree.value.paths.filter(file=>path.posix.basename(path.posix.dirname(file))===slug);
  if(!matches.length){if(tree.value.paths.length>80)throw new Error('无法准确定位社区技能，请使用仓库内技能目录链接');for(let start=0;start<tree.value.paths.length;start+=6){const batch=await Promise.all(tree.value.paths.slice(start,start+6).map(async file=>({file,info:await this.info(repo,tree.value.sha,file,signal)})));matches.push(...batch.filter(item=>item.info.value.name===slug).map(item=>item.file));}}
  if(matches.length!==1)throw new Error('社区技能目录不唯一或已移除，请使用准确的 GitHub 子目录链接');return {kind:'github',url:repo,subdir:path.posix.dirname(matches[0])==='.'?'':path.posix.dirname(matches[0])};
 }
 roots(project=''){
  const definitions=agentLibraries(this.userHome,this.env),roots=definitions.map(item=>({...item,root:path.resolve(item.root),scope:'用户'}));
  if(project){if(typeof project!=='string'||!path.isAbsolute(project))throw new Error('项目目录须为完整路径');const projectRoots=new Set();for(const item of definitions){if(!item.projectRelative||projectRoots.has(item.projectRelative))continue;projectRoots.add(item.projectRelative);roots.push({...item,label:item.projectRelative==='.trae/skills'?'Trae / Trae CN':item.label,id:item.id+'-project',root:path.join(project,item.projectRelative),markers:[],scope:'项目'});}}

  return roots;
 }
 async scan(root,signal){
  const items=[],warnings=[];let visited=0;
  const visit=async(directory,relative='',depth=0)=>{
   signal?.throwIfAborted();if(++visited>5000||depth>12)throw new Error('技能库目录过多或层级过深');
   const entries=await fs.readdir(directory,{withFileTypes:true}),instruction=entries.find(item=>item.name==='SKILL.md'&&item.isFile());
   if(instruction){const file=path.join(directory,'SKILL.md'),stat=await fs.lstat(file);if(stat.isSymbolicLink()||stat.size>LIMITS.skill){warnings.push('已跳过链接或过大的指令文件：'+relative);return;}try{const info=skillInfo(await fs.readFile(file),path.basename(directory));items.push({id:root.id+':'+relative,name:info.name,description:info.description,path:directory,label:root.label,scope:root.scope,readOnly:!!root.readOnly,category:root.category,diagnostics:info.diagnostics,selection:{kind:'agent',root:root.id,relative}});}catch(error){warnings.push(relative+'：'+error.message);}return;}
   for(const entry of entries){if(entry.isSymbolicLink()){warnings.push('已跳过符号链接：'+path.join(relative,entry.name));continue;}if(entry.isDirectory()&&!ignored.has(entry.name))await visit(path.join(directory,entry.name),relative?relative+'/'+entry.name:entry.name,depth+1);}
  };
  const info=await fs.lstat(root.root).catch(error=>{if(error.code==='ENOENT')return null;throw error;});if(!info)return {items,warnings,available:false};if(info.isSymbolicLink()||!info.isDirectory())throw new Error('技能库目录不能是链接或普通文件');await visit(root.root);return {items,warnings,available:true};
 }
 async libraries({project=''}={},signal){
  const libraries=[];for(const root of this.roots(project)){try{const result=await this.scan(root,signal);const detected=result.available||(await Promise.all(root.markers.map(marker=>fs.stat(marker).then(info=>info.isDirectory(),()=>false)))).some(Boolean);libraries.push({...root,...result,detected,projectRoot:root.projectRelative&&project?path.join(project,root.projectRelative):root.projectRelative||null});}catch(error){if(signal?.aborted)throw error;libraries.push({...root,items:[],warnings:[error.message],available:false});}}
  return {libraries};
 }
 async agentSource(selection,project='',signal,{view=false}={}){
  const root=this.roots(project).find(item=>item.id===selection?.root);if(!root)throw new Error('Agent 技能库无效');if(root.readOnly&&!view)throw new Error('原 Agent 的插件 / 内置技能仅供查看，不能自动导入');const relative=selection.relative?safeRelative(selection.relative):'';
  const target=inside(root.root,path.join(root.root,relative));for(const directory of [root.root,...relative.split('/').filter(Boolean).map((_,i)=>path.join(root.root,...relative.split('/').slice(0,i+1)))])if((await fs.lstat(directory)).isSymbolicLink())throw new Error('技能来源包含符号链接，请先转换为普通目录');
  signal?.throwIfAborted();const instruction=await fs.lstat(path.join(target,'SKILL.md'));if(!instruction.isFile()||instruction.isSymbolicLink())throw new Error('未找到普通 SKILL.md');return {kind:'local',path:target,label:root.label};
 }
 async agentDetail(selection,project='',signal){const source=await this.agentSource(selection,project,signal,{view:true});const file=path.join(source.path,'SKILL.md'),info=await fs.lstat(file);if(info.size>LIMITS.skill)throw new Error('指令文件过大');return {name:path.basename(source.path),path:file,text:await fs.readFile(file,'utf8'),readOnly:!!this.roots(project).find(item=>item.id===selection.root)?.readOnly};}
 dispose(){this.cancel.abort();this.memory.clear();}
}
