import fs from 'node:fs/promises';import path from 'node:path';import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {LIMITS,readTree,inside,safeRelative} from './files.js';import {readZip} from './archive.js';
import {mib} from './limits.js';
const execute=promisify(execFile);
export function githubSource(value,ref='',subdir=''){
 let slug=String(value||'').trim(),tree='',ssh=slug.startsWith('git@github.com:');
 if(slug.startsWith('git@github.com:'))slug=slug.slice(15);
 else if(slug.startsWith('https://')){const url=new URL(slug);if(url.hostname!=='github.com'||url.username||url.password||url.search)throw new Error('请输入 GitHub 仓库地址，不要在地址中包含凭据');slug=decodeURIComponent(url.pathname).replace(/^\//,'');}
 const parts=slug.split('/');if(parts.length>2){if(!['tree','blob'].includes(parts[2]))throw new Error('GitHub 地址不正确');tree=parts.slice(3).join('/');slug=parts.slice(0,2).join('/');}
 slug=slug.replace(/\.git$/,'');if(slug.length>200||!/^[\w.-]+\/[\w.-]+$/.test(slug))throw new Error('请输入 owner/repo 或 GitHub 仓库链接');
 if(ref&&(/^[-]/.test(ref)||/[\s\x00-\x1f]/.test(ref)))throw new Error('分支或提交号无效');
 if(subdir){subdir=subdir.replaceAll('\\','/').replace(/\/$/,'');if(subdir.startsWith('/')||subdir.split('/').some(part=>part==='..'||part==='.'||!part))throw new Error('仓库内路径无效');}
 return {kind:'github',repo:slug,url:ssh?'git@github.com:'+slug+'.git':'https://github.com/'+slug+'.git',ref,subdir,tree};
}
export async function loadSource(input,stage,skillRoot,{git=execute,signal}={}){
 signal?.throwIfAborted();
 if(input.kind==='folder-upload'){
  if(!Array.isArray(input.files)||!input.files.length)throw new Error('文件夹上传无效');if(input.files.length>LIMITS.files)throw new Error('上传文件数量超过 '+LIMITS.files+' 个限制');const files=new Map(),names=new Set();let total=0;
  for(const file of input.files){signal?.throwIfAborted();const name=safeRelative(file.path),key=name.toLowerCase();if(names.has(key))throw new Error('上传目录存在重名文件');names.add(key);const bytes=Buffer.from(String(file.data),'base64');if(bytes.toString('base64')!==file.data)throw new Error('上传文件内容无效：'+name);if(bytes.length>LIMITS.file)throw new Error('上传单文件超过 '+mib(LIMITS.file)+' 限制：'+name);if((total+=bytes.length)>LIMITS.archive)throw new Error('上传总量超过 '+mib(LIMITS.archive)+' 限制；更大的本机技能请通过目录路径读取');files.set(name,bytes);}
  return {source:{kind:'folder-upload',label:String(input.label||'本地文件夹')},files};
 }
 const source=input.kind==='github'?githubSource(input.url,input.ref,input.subdir):{kind:input.kind,path:input.path?path.resolve(String(input.path)):undefined,label:String(input.label||'')};
 if(source.kind==='github'){
  const directory=path.join(stage,'repository'),hooks=path.join(stage,'empty-hooks');await fs.mkdir(hooks);
  const run=async args=>{const result=await git('git',['-c','core.hooksPath='+hooks,'-c','core.fsmonitor=false',...args],{cwd:stage,windowsHide:true,timeout:120000,maxBuffer:4*1024*1024,signal,env:{...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'Never',...(source.url.startsWith('git@')&&!process.env.GIT_SSH_COMMAND?{GIT_SSH_COMMAND:'ssh -o BatchMode=yes'}:{})}});return result.stdout;};
  if(source.tree){const refs=await run(['ls-remote','--heads','--tags',source.url]);const names=refs.split('\n').map(line=>line.split('\t')[1]?.replace(/^refs\/(heads|tags)\//,'')).filter(Boolean).filter(name=>!name.endsWith('^{}')&&(source.tree===name||source.tree.startsWith(name+'/'))).sort((a,b)=>b.length-a.length);if(!names.length)throw new Error('无法识别链接中的分支，请手动填写分支与目录');source.ref||=names[0];source.subdir||=source.tree.slice(names[0].length).replace(/^\//,'').replace(/(?:^|\/)SKILL\.md$/,'');}
  if(source.subdir)safeRelative(source.subdir);
  await run(['init',directory]);await run(['-C',directory,'remote','add','origin',source.url]);await run(['-C',directory,'fetch','--depth=1','--filter=blob:none','--no-tags','origin',source.ref||'HEAD']);
  if(source.subdir){await run(['-C',directory,'sparse-checkout','init','--cone']);await run(['-C',directory,'sparse-checkout','set','--',source.subdir]);}
  await run(['-C',directory,'-c','advice.detachedHead=false','checkout','--detach','FETCH_HEAD']);source.commit=(await run(['-C',directory,'rev-parse','HEAD'])).trim();delete source.tree;
  const root=source.subdir?inside(directory,path.join(directory,source.subdir)):directory;return {source,files:await readTree(root,{signal})};
 }
 if(!['local','zip','markdown'].includes(source.kind))throw new Error('来源类型无效');
 let bytes;
 if(source.path){
  const info=await fs.lstat(source.path);if(info.isSymbolicLink())throw new Error('来源不能是符号链接');
  if(source.kind==='local'&&info.isDirectory()){
   const relative=path.relative(source.path,skillRoot),nested=path.relative(skillRoot,source.path);
   if(!relative||!relative.startsWith('..')&&!path.isAbsolute(relative)||!nested||!nested.startsWith('..')&&!path.isAbsolute(nested))throw new Error('来源不能是 DSH 技能安装目录或其父子目录');
   return {source,files:await readTree(source.path,{signal})};
  }
  if(!info.isFile()||info.size>LIMITS.archive)throw new Error('来源文件无效或超过限制');bytes=await fs.readFile(source.path);
 }else{const encoded=String(input.data||'');bytes=Buffer.from(encoded,'base64');if(bytes.toString('base64')!==encoded||bytes.length>LIMITS.archive)throw new Error('上传文件无效或过大');}
 if(source.kind==='markdown'||source.path?.toLowerCase().endsWith('.md')){source.kind='markdown';return {source,files:new Map([['SKILL.md',bytes]])};}
 if(source.kind==='zip'||source.path?.toLowerCase().endsWith('.zip')){source.kind='zip';return {source,files:readZip(bytes)};}
 throw new Error('本地来源应为技能文件夹、Markdown 或 ZIP');
}
