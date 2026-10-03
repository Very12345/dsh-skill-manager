/** Install and boot the exact official Desktop runtime in a disposable web profile. */
import fs from 'node:fs/promises';import path from 'node:path';import {tmpdir} from 'node:os';import {spawn,execFile} from 'node:child_process';import {promisify} from 'node:util';import assert from 'node:assert/strict';
const execute=promisify(execFile),root=await fs.mkdtemp(path.join(tmpdir(),'dsh-skill-host-'));
const app='D:/Code/DeepSeek Harness/DeepSeek Harness.exe',cli='D:/Code/DeepSeek Harness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js';
const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!/(TOKEN|SECRET|PASSWORD|CREDENTIAL|API.?KEY)/i.test(key)&&!/^DSH_/i.test(key)));
Object.assign(env,{DSH_HOME:root,DSH_AGENTS_HOME:path.join(root,'agents'),ELECTRON_RUN_AS_NODE:'1'});let child,browser;
try{
 const version=JSON.parse(await fs.readFile('package.json','utf8')).version,archive=path.resolve('.tmp/very12345-dsh-skill-manager-'+version+'.tgz');
 const installed=await execute(app,['--expose-internals',cli,'plugin','--profile','web','add','file:'+archive.replaceAll('\\','/'),'--ignore-scripts'],{env,windowsHide:true,timeout:90000,maxBuffer:4*1024*1024});await fs.writeFile('.tmp/isolated-host-install.log',installed.stdout+installed.stderr);
 child=spawn(app,['--expose-internals',cli,'web','--port','0','--no-open'],{env,windowsHide:true,stdio:['ignore','pipe','pipe']});let output='';const capture=chunk=>{output=(output+String(chunk)).slice(-200000);};child.stdout.on('data',capture);child.stderr.on('data',capture);
 const deadline=Date.now()+30000;let base,catalog,uiUrl;
 while(Date.now()<deadline){
  if(child.exitCode!==null){await fs.writeFile('.tmp/isolated-host-start.log',output);throw new Error('Official test host exited before readiness');}
  const match=output.match(/https?:\/\/(?:127\.0\.0\.1|localhost):\d+[^\s\x1b]*/);if(match){const url=new URL(match[0].replace(/[),.;]+$/,''));base=url.origin;uiUrl=url.href;try{const response=await fetch(base+'/plugins/very12345-skill-manager');if(response.ok){const data=await response.json();if(data.ok){catalog=data.value;break;}}}catch{}}
  await new Promise(resolve=>setTimeout(resolve,100));
 }
 if(!catalog){await fs.writeFile('.tmp/isolated-host-start.log',output);throw new Error('Skill manager did not become active in the isolated official host');}
 assert.equal(catalog.skillRoot,path.join(root,'skills'));assert.equal(catalog.entries.length,0);
 const source=path.join(root,'source');await fs.mkdir(source);await fs.writeFile(path.join(source,'SKILL.md'),'---\nname: actual-host-fixture\ndescription: Isolated official host skill\n---\nFixture instructions.');
 const rpc=async value=>{const response=await fetch(base+'/plugins/very12345-skill-manager',{method:'POST',headers:{'Content-Type':'application/json','x-dsh-skill-manager':'1'},body:JSON.stringify(value)});const data=await response.json();if(!data.ok)throw new Error(data.error);return data.value;};
 const store=await rpc({action:'store',provider:'community',query:'a'});assert.match(store.hint,/两个字符/);assert.equal(store.providers.length,4);
 const plan=await rpc({action:'preview',source:{kind:'local',path:source}});await rpc({action:'commit',token:plan.token,decisions:[{key:plan.items[0].key,action:'install'}]});
 let discovered=false;const after=Date.now()+5000;while(Date.now()<after){const result=await (await fetch(base+'/plugins/very12345-skill-manager')).json();if(result.value.entries[0]?.hostVisible){discovered=true;break;}await new Promise(resolve=>setTimeout(resolve,100));}
 assert.equal(discovered,true,'Actual host discovers the installed skill');
 if(process.argv.includes('--ui')){
  for(const [name,description]of [['unmanaged-short','Short description'],['unmanaged-long','A long real host fixture description. '.repeat(30)]]){const directory=path.join(root,'skills',name);await fs.mkdir(directory);await fs.writeFile(path.join(directory,'SKILL.md'),'---\nname: '+name+'\ndescription: '+description+'\n---\nIsolated fixture.');}
  const {chromium}=await import('playwright');browser=await chromium.launch({headless:true,channel:process.platform==='win32'?'msedge':undefined});const page=await browser.newPage({viewport:{width:1400,height:1000},locale:'zh-CN'});page.setDefaultTimeout(15000);await page.goto(uiUrl);await page.getByRole('button',{name:'设置',exact:true}).waitFor();
  const welcome=page.getByRole('dialog').filter({hasText:'预览版说明'});await welcome.waitFor();await welcome.getByRole('button',{name:'继续',exact:true}).click();await welcome.waitFor({state:'hidden'});
  const defer=page.getByRole('button',{name:'稍后配置',exact:true});await defer.waitFor();await defer.click();await page.getByRole('dialog').waitFor({state:'hidden'});await page.waitForFunction(()=>!document.querySelector('[role=presentation]'));
  await page.getByRole('button',{name:'设置',exact:true}).click();await page.getByRole('button',{name:'技能管理',exact:true}).click();await page.getByRole('heading',{name:'技能管理',exact:true}).waitFor();await page.getByRole('tab',{name:'已有技能',exact:true}).click();await page.locator('.sm-existing-row').first().waitFor();const heights=await page.locator('.sm-existing-row').evaluateAll(rows=>rows.map(row=>row.getBoundingClientRect().height));assert.ok(heights.length>=3&&heights.every(height=>height===96));assert.ok(await page.locator('.sm-page').evaluate(el=>el.getBoundingClientRect().width<=920&&el.scrollWidth===el.clientWidth));await fs.mkdir('.tmp/ui',{recursive:true});await page.screenshot({path:'.tmp/ui/actual-host-existing.png'});console.log('Actual official DSH settings UI: plugin integration, bounded content width and uniform native skill rows PASS');
 }
 console.log('Official DSH 0.2 Desktop bundled runtime: isolated profile install, activation, HTTP preview/commit and native skill discovery PASS');
}finally{await browser?.close();if(child&&child.exitCode===null){child.kill();await new Promise(resolve=>child.once('exit',resolve));}await fs.rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:100});}
