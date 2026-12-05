import {readFile,writeFile} from 'node:fs/promises';
const file=new URL('../dist-demo/manifest.json',import.meta.url);
const manifest=JSON.parse(await readFile(file,'utf8'));
manifest.name='Sprout Demo';
manifest.version_name=`${manifest.version} demo`;
manifest.description='Demo — simulated activity on ChatGPT. No live accounting, activity capture, or activity persistence.';
await writeFile(file,JSON.stringify(manifest,null,2)+'\n');
