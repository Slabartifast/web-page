import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Pages converts Markdown too. Fail before publication on invalid text encoding.
const textFiles = ['tower_defense_demo_codex.html','README.md','AGENTS.md','STATUS.md','HANDOFF.md'];
// The source owns its workflow; the larger publication repo keeps it one level up.
let workflow = path.join(root,'.github/workflows/tower-defense-tests.yml');
try { await fs.access(workflow); }
catch (error) {
  if (error.code !== 'ENOENT') throw error;
  workflow = path.join(root,'../.github/workflows/tower-defense-tests.yml');
}
textFiles.push(path.relative(root,workflow));
for (const directory of ['scripts','styles']) {
  for (const item of await fs.readdir(path.join(root,directory),{withFileTypes:true})) {
    if (item.isFile() && /\.(?:js|mjs|cjs|json|css|ps1|md)$/.test(item.name)) textFiles.push(`${directory}/${item.name}`);
  }
}
for (const file of textFiles) {
  try { new TextDecoder('utf-8',{fatal:true}).decode(await fs.readFile(path.join(root,file))); }
  catch (error) { throw new Error(`Invalid UTF-8 in published text: ${file}`,{cause:error}); }
}
const html = await fs.readFile(path.join(root, 'tower_defense_demo_codex.html'), 'utf8');
const release = html.match(/RUN_LOG=.*createLog\(.*version:'(\d+)'/)?.[1];
if (!release) throw new Error('Missing runtime release version');
let checked = 0;
for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
  const source = match[1].match(/\bsrc="([^"]+)"/);
  if (source && new URL(source[1],'https://game.local/').searchParams.get('v') !== release) {
    throw new Error(`Runtime script cache key must match release ${release}: ${source[1]}`);
  }
  const file = source ? source[1].split('?')[0] : 'inline-game.js';
  const code = source ? await fs.readFile(path.join(root, file), 'utf8') : match[2];
  new vm.Script(code, { filename: file });
  checked += 1;
}
console.log(`Syntax and script references OK (${checked} scripts).`);
