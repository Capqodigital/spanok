// Spustenie: node app/test.mjs — dáta z 1. dňa hárku „Konzultácia 1“ (24.8.).
import assert from 'node:assert/strict';
import { calc, fmt, dur, exportTSV, emptyDay, nextStep, ROWS } from './logic.js';

const d = emptyDay();
d.wake = '09:05';
Object.assign(d.naps[0], { settle: '12:00', start: '12:10', end: '12:45' });
Object.assign(d.naps[1], { settle: '15:35', start: '15:40', end: '16:25' });
Object.assign(d.bed, { settle: '20:45', start: '20:58' });
d.night = [{ t: '3:16', note: 'kojenie' }, { t: '5:13', note: '' }];

const c = calc(d);
// Hodnoty, ktoré dopočítala tabuľka poradkyne:
assert.equal(fmt(c.s1), '0:35');
assert.equal(fmt(c.bo1), '3:05');
assert.equal(fmt(c.s2), '0:45');
assert.equal(fmt(c.bo2), '2:55');
assert.equal(fmt(c.bo3), '4:33');
assert.equal(fmt(c.naps), '1:20');
assert.equal(fmt(c.day), '11:53');
assert.equal(dur('23:50', '0:20'), 30);

assert.equal(ROWS.length, 27);
const rows = exportTSV([['2026-08-24', d], ['2026-08-25', emptyDay()]]).split('\n');
assert.equal(rows.length, 27);
assert.equal(rows[0], '24.8.\t25.8.');
assert.equal(rows[22].split('\t')[0], '3:16 (kojenie), 5:13');
assert.equal(rows[25].split('\t')[0], '11:53');

assert.equal(nextStep(emptyDay()).label, 'Zobudila sa ráno');
assert.equal(nextStep({ ...emptyDay(), wake: '7:00' }).label, 'Začínam uspávať (1. spánok)');
assert.equal(nextStep(d), null);
const { parseTime } = await import('./logic.js');
for (const [inp, out] of [['950', '09:50'], ['0950', '09:50'], ['9:50', '09:50'], ['9.5', '09:05'], ['7', '07:00'],
  ['2358', '23:58'], ['', ''], ['  ', ''], ['2460', null], ['25', null], ['12345', null], ['ab', null], ['0', '00:00']])
  assert.equal(parseTime(inp), out, inp);
console.log('OK – všetky testy prešli');
