import { readFile, writeFile } from 'node:fs/promises';
const file = new URL('../dist-validation/manifest.json', import.meta.url);
const manifest = JSON.parse(await readFile(file, 'utf8'));
manifest.name = 'Sprout — Adapter validation';
manifest.version_name = `${manifest.version} adapter validation`;
manifest.description = 'Developer-only DOM validation. Starts off. No energy accounting or activity persistence.';
await writeFile(file, JSON.stringify(manifest, null, 2) + '\n');
