import {SkillManager} from './manager.js';
import {LIMITS,mib} from './limits.js';
import {registerDollarSkills} from './invocation.js';
export const name='very12345-skill-manager';export const inject=['webServer','skills'];export const ROUTE='/plugins/very12345-skill-manager';
export {SkillManager};
export function trusted(req){
 if(req.headers['sec-fetch-site']==='cross-site')return false;
 if(req.method==='GET')return true;
 if(req.headers['x-dsh-skill-manager']!=='1'||!req.headers['content-type']?.startsWith('application/json'))return false;
 if(req.headers.origin){try{const origin=new URL(req.headers.origin);if(origin.host!==req.headers.host&&origin.origin!=='dsh-app://app'&&req.headers.origin!=='dsh-app://app')return false;}catch{return false;}}
 return true;
}
const send=(res,status,data)=>{if(res.destroyed||res.writableEnded)return;res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
export function createHandler(manager,ready=Promise.resolve(),hosts=()=>[]){
 return async(req,res)=>{
  try{
   const authority=req.headers.host||'',hostname=new URL('http://'+authority).hostname;
   if(!['localhost','127.0.0.1','[::1]'].includes(hostname)&&!hosts().some(host=>host===authority||host===hostname)&&!(hostname==='app'&&req.headers.origin==='dsh-app://app'))return send(res,403,{ok:false,error:'Host 校验失败'});
   if(!trusted(req))return send(res,403,{ok:false,error:'请求来源校验失败'});await ready;
   const url=new URL(req.url,'http://localhost');
   if(req.method==='GET'){
    if(url.pathname===ROUTE+'/export'){const file=await manager.export(url.searchParams.get('id'));res.writeHead(200,{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="'+file.name+'"','Cache-Control':'no-store'});res.end(file.bytes);return;}
    if(url.pathname===ROUTE+'/detail')return send(res,200,{ok:true,value:await manager.detail(url.searchParams.get('id'))});
    if(url.pathname===ROUTE+'/comparison')return send(res,200,{ok:true,value:await manager.comparison(url.searchParams.get('token'),url.searchParams.get('key'),url.searchParams.get('file'))});
    if(url.pathname!==ROUTE)return send(res,404,{ok:false,error:'接口不存在'});
    return send(res,200,{ok:true,value:await manager.catalog()});
   }
   if(req.method!=='POST'||url.pathname!==ROUTE)return send(res,405,{ok:false,error:'方法不支持'});
   let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>LIMITS.request)throw new Error('上传请求超过 '+mib(LIMITS.request)+' 限制');chunks.push(chunk);}const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));let value;
   const controller=new AbortController();req.once('aborted',()=>controller.abort());res.once('close',()=>{if(!res.writableEnded)controller.abort();});
   switch(data.action){
    case 'store':value=await manager.discovery.store(data,controller.signal);break;
    case 'libraries':value=await manager.discovery.libraries(data,controller.signal);break;
    case 'agent-detail':value=await manager.discovery.agentDetail(data.selection,data.project,controller.signal);break;
    case 'preview-discovered':{const source=data.selection?.kind==='agent'?await manager.discovery.agentSource(data.selection,data.project,controller.signal):await manager.discovery.remoteSource(data.selection,controller.signal);value=await manager.prepare(source,controller.signal);break;}
    case 'preview':value=await manager.prepare(data.source,controller.signal);break;
    case 'preview-update':value=await manager.prepareUpdate(data.id,data.scope==='source',controller.signal);break;
    case 'commit':value=await manager.commit(data.token,data.decisions);break;
    case 'discard':value=await manager.discard(data.token);break;
    case 'toggle':if(typeof data.enabled!=='boolean')throw new Error('启用状态无效');value=await manager.toggle(data.id,data.enabled);break;
    case 'remove':value=await manager.remove(data.id);break;
    case 'undo':value=await manager.undo(data.id);break;
    default:throw new Error('操作无效');
   }
   return send(res,200,{ok:true,value:value??{}});
  }catch(error){return send(res,400,{ok:false,error:error.message||'操作失败'});}
 };
}
export function apply(ctx){
 registerDollarSkills(ctx);
 const registry={async list(){
  let presets;try{presets=ctx.get('agentPresets');}catch{}
  const lease=presets?.acquireScope?await presets.acquireScope('standard'):undefined;
  try{return await ctx.skills.list(lease?{scope:lease.key}:undefined);}
  finally{await lease?.[Symbol.asyncDispose]?.();}
 }};
 const manager=new SkillManager({registry}),ready=manager.init();ready.catch(()=>{});ctx.provide('very12345SkillManager',manager);
 const handler=createHandler(manager,ready,()=>{try{return ctx.get('connection')?.trustedHosts||[];}catch{return [];}});
 ctx.effect(()=>ctx.webServer.register({kind:'prefix',path:ROUTE,handler}));
 ctx.effect(()=>{const timer=setInterval(()=>{for(const [token,plan]of manager.plans)if(Date.now()-plan.created>15*60*1000)void manager.discard(token).catch(()=>{});},60000);timer.unref?.();return()=>{clearInterval(timer);void manager.dispose();};});
}
