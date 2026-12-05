import {readFile,writeFile} from 'node:fs/promises';
const file=new URL('../dist-demo/manifest.json',import.meta.url);
const manifest=JSON.parse(await readFile(file,'utf8'));
manifest.name='Sprout';
manifest.version_name=`${manifest.version} presentation`;
manifest.description='Illustrative electricity estimates beside ChatGPT. Presentation figures use the bundled 0.3 Wh proxy; no activity is captured or persisted.';
await writeFile(file,JSON.stringify(manifest,null,2)+'\n');
