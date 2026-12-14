import {isUserInvocable,renderSkillContent} from '@deepseek-ai/dsh-skill';
import {createUserMessage} from '@deepseek-ai/dsh-llm/message';

export function dollarSkillNames(messages){
 const names=new Set();for(const message of messages||[]){if(message.role!=='user'||message.source?.kind!=='user')continue;for(const block of message.content||[]){if(block.type!=='text')continue;for(const match of block.text.matchAll(/(?:^|\s)\$([a-z0-9]+(?:-[a-z0-9]+)*)(?=\s|$)/g))if(match[1].length<=64)names.add(match[1]);}}
 return [...names];
}
export function registerDollarSkills(ctx){
 // Wrap the native slash/catalog listeners so mixed /name + $name loads once.
 return ctx.on('agent/pre-step',async({agent,messages,signal},next)=>{
  const decision=await next();if(decision.kind==='reject')return decision;const names=dollarSkillNames(messages);if(!names.length)return decision;signal.throwIfAborted();
  const loaded=new Set(decision.messages.filter(message=>message.source?.kind==='skill-invocation'&&message.source.form==='instructions').map(message=>message.source.name)),injections=[];
  // Match native slash lookup on 0.3, including the execution host of a remote workspace.
  const wd=ctx.get?.('workingDirectory');
  const host=wd?.host?.(agent.session);
  const cwd=host?.cwd??(wd?.ensure?await wd.ensure(agent,signal):agent.session.header.cwd);
  const lookup={cwd,scope:agent,signal,...(host?{host:host.id}:{})};
  const hosts=ctx.get?.('toolExecHosts');
  for(const name of names){
   if(loaded.has(name))continue;
   const skill=await ctx.skills.get(name,lookup);
   signal.throwIfAborted();
   if(!skill||!isUserInvocable(skill))continue;
   const base=skill.resourceBase;
   if(host&&hosts?.allowHostSwitch===false&&base&&base.kind!=='url'&&!(base.kind==='directory'&&base.host===host.id))continue;
   const located=base?.kind==='directory'&&wd?{...skill,resourceBase:{kind:'directory',path:base.path,...(hosts?.allowHostSwitch?{host:base.host??hosts.localAlias}:{})}}:skill;
   loaded.add(name);
   injections.push(createUserMessage({source:{kind:'skill-invocation',name:skill.name,form:'instructions'},content:[{type:'text',text:renderSkillContent(located)}]}));
  }
  return injections.length?{...decision,messages:[...decision.messages,...injections]}:decision;
 },{prepend:true});
}
