import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {parseDocument} from 'yaml';
import {LIMITS,mib} from './limits.js';export {LIMITS};
const ignored=new Set(['.git','node_modules','.tmp','__pycache__']);
export const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export const validName=name=>typeof name==='string'&&name.length<=64&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)&&!['con','prn','aux','nul'].includes(name);
export function inside(root,target){const relative=path.relative(path.resolve(root),path.resolve(target));if(relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative))throw new Error('路径超出管理目录');return target;}
export function safeRelative(value){
 const name=String(value).replaceAll('\\','/');
 if(!name||name.startsWith('/')||/^[a-z]:/i.test(name)||/[\x00-\x1f:]/.test(name))throw new Error('不安全的文件路径');
 for(const part of name.split('/'))if(!part||part==='.'||part==='..'||/[. ]$/.test(part)||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part))throw new Error('文件路径包含不安全或 Windows 保留名称');
 return name;
}
export async function plainRoot(root){await fs.mkdir(root,{recursive:true});if((await fs.lstat(root)).isSymbolicLink())throw new Error('管理目录不能是符号链接');return await fs.realpath(root);}
export async function readTree(root,{exclude=ignored,signal}={}){
 const files=new Map();let total=0;
 const visit=async(directory,prefix='',depth=0)=>{
  signal?.throwIfAborted();
  if(depth>16)throw new Error('技能目录层级过深');
  for(const entry of await fs.readdir(directory,{withFileTypes:true})){
   signal?.throwIfAborted();
   if(exclude.has(entry.name))continue;
   const name=safeRelative(prefix+entry.name),full=inside(root,path.join(directory,entry.name)),info=await fs.lstat(full);
   if(info.isSymbolicLink())throw new Error('来源或技能目录包含符号链接，请先转换为普通文件');
   if(info.isDirectory())await visit(full,name+'/',depth+1);
   else if(info.isFile()){
    if(info.size>LIMITS.file)throw new Error('技能单文件超过 '+mib(LIMITS.file)+' 限制：'+name+'（'+mib(info.size)+'）');
    if((total+=info.size)>LIMITS.total)throw new Error('技能总量超过 '+mib(LIMITS.total)+' 限制，读取到：'+name);
    if(files.size>=LIMITS.files)throw new Error('技能文件数量超过 '+LIMITS.files+' 个限制，读取到：'+name);
    files.set(name,await fs.readFile(full));
   }
  }
 };
 if((await fs.lstat(root)).isSymbolicLink())throw new Error('来源不能是符号链接');await visit(root);return files;
}
export async function writeTree(root,files){
 await fs.mkdir(root,{recursive:true});
 for(const [name,bytes] of files){const target=inside(root,path.join(root,safeRelative(name)));await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,bytes);}
}
export const manifest=files=>Object.fromEntries([...files].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([name,bytes])=>[name,hash(bytes)]));
export const fingerprint=files=>hash(JSON.stringify(manifest(files)));
export function skillInfo(bytes,fallback){
 if(!bytes||bytes.length>LIMITS.skill)throw new Error('SKILL.md 缺失或超过 1 MiB');
 const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/^\uFEFF/,''),match=text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
 const diagnostics=[];let data={};
 if(match){const doc=parseDocument(match[1],{uniqueKeys:true});if(doc.errors.length)throw new Error('技能 frontmatter 无法解析：'+doc.errors[0].message);data=doc.toJSON()||{};if(typeof data!=='object'||Array.isArray(data))throw new Error('技能 frontmatter 必须是对象');}
 else diagnostics.push('缺少 YAML frontmatter');
 const name=data.name||fallback,description=typeof data.description==='string'?data.description.trim():'';
 if(!validName(name))diagnostics.push('name 须为不超过 64 字符的小写英文、数字和连字符');
 if(!description)diagnostics.push('缺少 description');
 for(const key of ['disable-model-invocation','user-invocable'])if(data[key]!==undefined&&typeof data[key]!=='boolean')diagnostics.push(key+' 必须是布尔值');
 for(const key of ['disableModelInvocation','modelInvocable','userInvocable'])if(data[key]!==undefined)diagnostics.push('不支持旧字段 '+key+'，请使用 disable-model-invocation / user-invocable');
 const warnings=[];if(/\]\(\.\.\//.test(text))warnings.push('存在指向技能目录外的相对链接，请确认相关资源可用');
 return {name,description,diagnostics,warnings,text,metadata:data.metadata||{},modelInvocable:data['disable-model-invocation']!==true,userInvocable:data['user-invocable']!==false};
}
export function renameSkill(files,name){
 if(!validName(name))throw new Error('技能名称无效');
 const result=new Map(files),info=skillInfo(result.get('SKILL.md'),name);
 if(info.name!==name){const match=info.text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);if(!match)throw new Error('技能缺少 frontmatter');const doc=parseDocument(match[1]);doc.set('name',name);result.set('SKILL.md',Buffer.from('---\n'+doc.toString()+'---\n'+info.text.slice(match[0].length)));}
 return result;
}
export function discover(files,label='skill'){
 const bundles=[...files.keys()].filter(name=>path.posix.basename(name)==='SKILL.md').sort((a,b)=>a.length-b.length),picked=[];
 for(const skillPath of bundles){const dir=path.posix.dirname(skillPath),prefix=dir==='.'?'':dir+'/';if(picked.some(item=>item.prefix&&prefix.startsWith(item.prefix)||item.prefix===''))continue;const content=new Map([...files].filter(([file])=>file.startsWith(prefix)).map(([file,bytes])=>[file.slice(prefix.length),bytes]));picked.push({itemPath:skillPath,prefix,files:content});}
 if(!bundles.length)for(const [name,bytes] of files)if(name.endsWith('.md')){try{const info=skillInfo(bytes,path.posix.basename(name,'.md'));if(!info.diagnostics.length)picked.push({itemPath:name,prefix:name,files:new Map([['SKILL.md',bytes]])});}catch{}}
 return picked.map((item,index)=>{try{return {...item,key:String(index),...skillInfo(item.files.get('SKILL.md'),path.posix.basename(path.posix.dirname(item.itemPath))==='.'?label:path.posix.basename(path.posix.dirname(item.itemPath)))};}catch(error){return {...item,key:String(index),name:'',description:'',diagnostics:[error.message],warnings:[]};}});
}
export function canonical(files){const normalized=new Map(files);if(!normalized.has('SKILL.md')&&normalized.has('SKILL.md.disabled')){normalized.set('SKILL.md',normalized.get('SKILL.md.disabled'));normalized.delete('SKILL.md.disabled');}return normalized;}
export function mergeUpdate(baseline,local,remote){
 const merged=new Map(),changes=[],conflicts=[];
 for(const name of new Set([...Object.keys(baseline),...local.keys(),...remote.keys()])){
  const before=baseline[name],a=local.get(name),b=remote.get(name),localHash=a?hash(a):undefined,remoteHash=b?hash(b):undefined;
  const modified=localHash!==before,upstream=remoteHash!==before,conflict=modified&&upstream&&localHash!==remoteHash;
  const chosen=modified?a:b;if(chosen)merged.set(name,chosen);
  if(upstream)changes.push({path:name,kind:before===undefined?'added':remoteHash===undefined?'removed':'modified',conflict});
  if(conflict)conflicts.push(name);
 }
 return {files:merged,changes,conflicts};
}
