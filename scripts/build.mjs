import {build} from 'esbuild';import fs from 'node:fs/promises';
await fs.mkdir('lib',{recursive:true});
await build({entryPoints:['src/index.js'],bundle:true,platform:'node',format:'esm',outfile:'lib/index.js',target:'node22',external:['@deepseek-ai/dsh-skill','@deepseek-ai/dsh-llm/message'],banner:{js:'import {createRequire as createSkillRequire} from "node:module";const require=createSkillRequire(import.meta.url);'}});
const css=await fs.readFile('src/theme.css','utf8')+await fs.readFile('src/client.css','utf8');
const result=await build({entryPoints:['src/client.jsx'],bundle:true,format:'cjs',write:false,external:['react','react/jsx-runtime','@deepseek-ai/dsh-client-ui-primitives'],target:'es2022',jsx:'automatic',define:{__CSS__:JSON.stringify(css)}});
await fs.writeFile('lib/client.js','window.__ModuleLoader__.load({id:"@very12345/dsh-skill-manager",factory:function(require){var module={exports:{}};var exports=module.exports;\n'+result.outputFiles[0].text+'\nreturn module.exports;}});\n');
