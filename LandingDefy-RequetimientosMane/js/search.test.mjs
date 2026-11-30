// node js/search.test.mjs
import assert from 'node:assert/strict';
import { filterProducts } from './search.js';
import { PRODUCTS, SOLUTIONS } from './data.js';

const ids = (r) => r.map((p) => p.id);
assert.ok(ids(filterProducts(PRODUCTS, { q: 'firewall' })).includes('fortigate'), 'firewall → FortiGate (ejemplo del documento)');
assert.ok(ids(filterProducts(PRODUCTS, { q: 'FortiGate' })).includes('fortigate'));
assert.ok(ids(filterProducts(PRODUCTS, { q: 'inalámbrico' })).includes('fortiap'), 'acentos ignorados');
assert.deepEqual(ids(filterProducts(PRODUCTS, { brand: 'Microsoft' })), ['m365', 'winserver']);
assert.equal(filterProducts(PRODUCTS, { q: 'fortinet wifi' }).length, 1, 'todas las palabras deben coincidir');
assert.equal(filterProducts(PRODUCTS, { q: 'zzz' }).length, 0);
// cada producto apunta a una solución existente y a una subcategoría de esa solución
for (const p of PRODUCTS) {
  const s = SOLUTIONS.find((x) => x.id === p.sol);
  assert.ok(s, `${p.id}: solución ${p.sol}`);
  assert.ok(s.subs.includes(p.sub), `${p.id}: subcategoría ${p.sub}`);
}
console.log('search: ok');
