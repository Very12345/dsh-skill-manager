import path from 'node:path';
// Paths are data, never create another Agent's directories or evaluate its config.
export function agentLibraries(home,env){
 const config=env.XDG_CONFIG_HOME||path.join(home,'.config'),at=relative=>path.join(home,relative);
 const row=(id,label,user,project,markers=[],docs='',note='')=>({id,label,root:at(user),projectRelative:project,markers:markers.map(at),docs,note,category:'user'});
 const definitions=[
  row('codex','Codex','.codex/skills','.codex/skills',['.codex'],'https://developers.openai.com/codex/skills/'),
  row('claude','Claude Code','.claude/skills','.claude/skills',['.claude'],'https://code.claude.com/docs/en/skills'),
  row('cursor','Cursor','.cursor/skills','.cursor/skills',['.cursor'],'https://cursor.com/docs/context/skills'),
  row('copilot','GitHub Copilot','.copilot/skills','.github/skills',['.copilot'],'https://docs.github.com/en/copilot/concepts/agents/about-agent-skills'),
  row('gemini','Gemini CLI','.gemini/skills','.gemini/skills',['.gemini'],'https://geminicli.com/docs/cli/skills/'),
  row('opencode','OpenCode','.config/opencode/skills','.opencode/skills',['.config/opencode','AppData/Roaming/ai.opencode.desktop'],'https://opencode.ai/docs/skills/','还可读取 Claude 与共享 .agents 技能目录。'),
  row('windsurf','Windsurf','.codeium/windsurf/skills','.windsurf/skills',['.codeium/windsurf'],'https://docs.windsurf.com/windsurf/cascade/skills'),
  row('qwen','Qwen Code','.qwen/skills','.qwen/skills',['.qwen'],'https://qwenlm.github.io/qwen-code-docs/en/users/features/skills/'),
  row('agents','共享 Agent Skills','.agents/skills','.agents/skills',['.agents'],'https://agentskills.io/'),
  row('agents-config','共享 Agent Skills（config）','.config/agents/skills',null,['.config/agents'],'https://agentskills.io/'),
  row('cline','Cline（旧目录）','.cline/skills','.cline/skills',['.cline'],'https://docs.cline.bot/features/skills'),
  row('continue','Continue','.continue/skills','.continue/skills',['.continue'],'https://docs.continue.dev/customize/skills'),
  row('trae','Trae 国际版','.trae/skills','.trae/skills',['.trae'],'https://docs.trae.ai/ide/skills'),
  row('trae-cn','TraeCode / TraeWork CN','.trae-cn/skills','.trae/skills',['.trae-cn','AppData/Roaming/Trae CN','AppData/Roaming/TRAE SOLO CN'],'https://docs.trae.cn/work_skills','IDE、SOLO / TraeWork CN 共用国内版技能目录；CLI 也可读取此目录。'),
  row('trae-cli','TraeCode CLI','.traecli/skills','.traecli/skills',['.traecli'],'https://docs.trae.cn/cli_skills','同时兼容 .trae-cn/skills 和项目 .trae/skills。'),
  row('codebuddy','CodeBuddy / CodeBuddy CN','.codebuddy/skills','.codebuddy/skills',['.codebuddy','.codebuddycn','AppData/Roaming/CodeBuddy CN'],'https://www.codebuddy.ai/docs/cli/skills','插件市场与普通用户技能分开存储；市场技能在“插件 / 内置”范围中查看。'),
  row('workbuddy','WorkBuddy','.workbuddy/skills',null,['.workbuddy'],'https://www.codebuddy.ai/docs/cli/plugins-reference','用户目录为空时，已安装技能可能来自插件缓存；可切换“插件 / 内置”查看并核对原应用。'),
  row('qoder','Qoder / Qoder CLI','.qoder/skills','.qoder/skills',['.qoder','.qoder-cli'],'https://docs.qoder.com/cli/Skills','CLI 与 IDE 的扩展技能使用 .qoder/skills；CLI 可用 /skills reload 刷新。'),
  row('qoder-cn','Qoder CN','.qoder-cn/skills','.qoder/skills',['.qoder-cn'],'https://docs.qoder.com/qoder/skills','国内版用户目录独立，项目目录仍为 .qoder/skills。'),
  row('qoderwork','QoderWork','.qoderwork/skills',null,['.qoderwork'],'https://docs.qoder.com/qoderwork/skills'),
  row('kimi','Kimi Code / VS Code 插件','.kimi/skills','.kimi/skills',['.kimi','.kimi-code'],'https://github.com/MoonshotAI/kimi-cli/blob/main/docs/en/customization/skills.md','还会读取已存在的 Claude、Codex 和共享 Agent Skills 目录；.kimi-code 是运行配置目录，不是默认技能目录。'),
  row('reasonix','Reasonix','.reasonix/skills','.reasonix/skills',['.reasonix'],'https://github.com/vercel-labs/skills#supported-agents','这里提供标准 Agent Skills 目录引导；原应用是否加载请在其界面核对。'),
 ];
 definitions.find(item=>item.id==='codex').root=path.join(env.CODEX_HOME||at('.codex'),'skills');
 definitions.find(item=>item.id==='claude').root=path.join(env.CLAUDE_CONFIG_DIR||at('.claude'),'skills');
 definitions.find(item=>item.id==='opencode').root=path.join(config,'opencode/skills');definitions.find(item=>item.id==='agents-config').root=path.join(config,'agents/skills');
 const supplemental=[
  ['codex-plugins','Codex · 插件技能','.codex/plugins/cache','codex'],
  ['claude-plugins','Claude Code · 插件技能','.claude/plugins/cache','claude'],
  ['trae-cn-builtin','TraeCode / TraeWork CN · 内置','.trae-cn/builtin','trae-cn'],
  ['trae-cn-builtin-extra','Trae CN · 额外内置','.trae-cn/builtin_skills','trae-cn'],
  ['codebuddy-market','CodeBuddy CN · 技能市场','.codebuddy/skills-marketplace/skills','codebuddy'],
  ['codebuddy-plugins','CodeBuddy CN · 插件市场缓存','.codebuddy/plugins/marketplaces','codebuddy'],
  ['workbuddy-plugins','WorkBuddy · 插件技能','.workbuddy/plugins/cache','workbuddy'],
 ];
 for(const [id,label,relative,parent]of supplemental){const guide=definitions.find(item=>item.id===parent);definitions.push({...guide,id,label,root:at(relative),projectRelative:null,category:'plugin',readOnly:true,note:'原 Agent 管理的插件 / 内置说明，仅查看。市场缓存不一定已安装，缓存也不代表当前启用；可能依赖原应用工具和运行时。'});}
 return definitions;
}
