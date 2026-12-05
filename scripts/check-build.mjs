import { readFile, access } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { resolve, join } from 'node:path';

const output = resolve(process.argv[2] ?? 'dist');
const manifest = JSON.parse(await readFile(join(output, 'manifest.json'), 'utf8'));
assert.equal(manifest.manifest_version, 3);
assert.deepEqual(manifest.permissions, ['storage']);
assert.equal(manifest.background.type, 'module');
assert.deepEqual(manifest.content_scripts.flatMap(script => script.matches), ['https://chatgpt.com/*']);
assert.equal(manifest.host_permissions, undefined);
for (const file of [manifest.background.service_worker, manifest.action.default_popup,
  ...manifest.content_scripts.flatMap(script => script.js)]) {
  await access(join(output, file));
}
const content = await readFile(join(output, 'content.js'), 'utf8');
assert.ok(!/^\s*(import|export)\s/m.test(content), 'Content script must run as a classic script.');
assert.ok(!/process\.env/.test(content), 'Content script must not require Node process.env.');
if (output.endsWith('dist-validation')) {
  assert.match(manifest.name, /Adapter validation/);
  assert.ok(content.includes('Start validation'), 'Validation controls must be bundled.');
  await access(join(output, 'adapter-check.html'));
} else {
  assert.ok(!content.includes('Start validation'), 'Release must exclude validation controls.');
}
if(output.endsWith('dist-demo')) {
  assert.equal(manifest.name,'Sprout');
  assert.ok(content.includes('Illustrative estimate') && content.includes('sprout-presentation-surface'), 'Presentation must retain the illustrative-estimate disclosure.');
  assert.ok(!content.includes('sprout-demo-controls'),'Presentation must omit the top toolbar.');
} else assert.ok(!content.includes('sprout-presentation-surface'), 'Ordinary builds must exclude the showcase surface.');
console.log('Manifest, entry points, browser globals, and validation isolation verified.');
