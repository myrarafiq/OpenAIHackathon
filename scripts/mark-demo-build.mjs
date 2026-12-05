import {readFile,writeFile} from 'node:fs/promises';
const file=new URL('../dist-demo/manifest.json',import.meta.url);
const manifest=JSON.parse(await readFile(file,'utf8'));
manifest.name='Sprout';
manifest.version_name=`${manifest.version} presentation`;
manifest.description='Illustrative electricity estimates beside ChatGPT. Sample activity plus observed sends use a 0.3 Wh proxy. No message contents are read; no activity is persisted.';
await writeFile(file,JSON.stringify(manifest,null,2)+'\n');
