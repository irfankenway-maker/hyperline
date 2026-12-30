// The patch notes in the game: the version being built comes first, in order, and every line says something. node --test scripts/notes.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { NOTES, KINDS, after } from '../src/notes.js';
const V = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url))).version;
test('the version being built comes first', () => { assert.equal(NOTES[0].v, V('../package.json')); assert.equal(V('../desktop/package.json'), V('../package.json')); });
test('newest first, none twice, all filled in', () => { NOTES.forEach((e, i) => { assert.equal(after(e.v).length, i, e.v); assert.ok(e.t && e.t.length < 28 && /^\d+ \w+ 20\d\d$/.test(e.d), e.v); const L = Object.keys(KINDS).flatMap((k) => e[k] ?? []); assert.ok(L.length > 0 && L.length < 8, e.v); assert.ok(L.every((x) => x.length > 8 && x.length < 120 && !x.endsWith('.')), e.v); }); });
test('a strange or missing memory of what was read does no harm', () => { for (const s of [undefined, null, 3, 'abc', '', {}]) assert.equal(after(s).at(-1).v, '3.0.0'); assert.equal(after('9.9.9').length, 0); });
