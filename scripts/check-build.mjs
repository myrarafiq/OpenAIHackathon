import { readFile, access } from 'node:fs/promises';
import assert from 'node:assert/strict';

const manifest = JSON.parse(await readFile('dist/manifest.json', 'utf8'));
assert.equal(manifest.manifest_version, 3);
assert.deepEqual(manifest.permissions, ['storage']);
assert.equal(manifest.background.type, 'module');
assert.deepEqual(manifest.content_scripts.flatMap(script => script.matches), ['https://chatgpt.com/*']);
assert.equal(manifest.host_permissions, undefined);
for (const file of [manifest.background.service_worker, manifest.action.default_popup,
  ...manifest.content_scripts.flatMap(script => script.js)]) {
  await access(new URL(`../dist/${file}`, import.meta.url));
}
const content = await readFile('dist/content.js', 'utf8');
assert.ok(!/^\s*(import|export)\s/m.test(content), 'Content script must run as a classic script.');
console.log('Release manifest and entry points verified.');
