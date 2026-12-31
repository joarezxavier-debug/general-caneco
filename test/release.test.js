import test from 'node:test';
import assert from 'node:assert/strict';
import { state } from '../tools/release.js';
import { VERSION } from '../version.js';

test('a versão foi atualizada depois da última mudança (npm run release)', () => {
  const s = state();
  assert.equal(s.saved, s.hash);
  assert.equal(VERSION, s.number);
});
