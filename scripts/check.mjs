import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'..');for(const dir of['src','scripts','tests'])for(const file of fs.readdirSync(path.join(root,dir))){if(!file.endsWith('.mjs'))continue;const r=spawnSync(process.execPath,['--check',path.join(root,dir,file)],{encoding:'utf8'});if(r.status){console.error(r.stderr);process.exit(1);}}
for(const file of['index.html','style.css','vendor/three.module.min.js','vendor/three.core.min.js','vendor/THREE-LICENSE.txt'])if(!fs.existsSync(path.join(root,file)))throw new Error('Missing '+file);
console.log('Module syntax and runtime assets are ready.');
