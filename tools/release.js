// Escreve o número da versão em sw.js e version.js quando algum arquivo do app muda.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root));

export function state() {
  const sw = read('sw.js').toString();
  const files = /const FILES = \[([^\]]+)\]/.exec(sw)[1].match(/'([^']+)'/g).map((s) => s.slice(1, -1)).filter((f) => f !== './' && f !== 'version.js');
  const hash = createHash('sha256');
  files.forEach((f) => hash.update(f).update(read(f)));
  hash.update(sw.replace(/const VERSION = .*/, ''));
  const [number, saved] = /const VERSION = '(\d+)-(\w+)'/.exec(sw).slice(1);
  return { sw, number: Number(number), saved, hash: hash.digest('hex').slice(0, 10) };
}

if (process.argv[1]?.endsWith('release.js')) {
  const { sw, number, saved, hash } = state();
  if (saved === hash) console.log(`Versão ${number}: nada mudou`);
  else {
    writeFileSync(new URL('sw.js', root), sw.replace(/const VERSION = .*/, `const VERSION = '${number + 1}-${hash}';`));
    writeFileSync(new URL('version.js', root), `export const VERSION = ${number + 1};\n`);
    console.log(`Versão ${number + 1}`);
  }
}
