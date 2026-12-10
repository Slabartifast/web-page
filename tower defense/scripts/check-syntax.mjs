import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = await fs.readFile(path.join(root, 'tower_defense_demo_codex.html'), 'utf8');
let checked = 0;
for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
  const source = match[1].match(/\bsrc="([^"]+)"/);
  const file = source ? source[1].split('?')[0] : 'inline-game.js';
  const code = source ? await fs.readFile(path.join(root, file), 'utf8') : match[2];
  new vm.Script(code, { filename: file });
  checked += 1;
}
console.log(`Syntax and script references OK (${checked} scripts).`);
