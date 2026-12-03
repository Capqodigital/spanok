// Spustenie: node app/test.mjs — dáta z 1. dňa hárku „Konzultácia 1“ (24.8.).
import assert from 'node:assert/strict';
import { calc, fmt, dur, exportTSV, emptyDay, nextStep, rows as sheetRows } from './logic.js';

const d = emptyDay();
d.wake = '09:05';
Object.assign(d.naps[0], { settle: '12:00', start: '12:10', end: '12:45' });
Object.assign(d.naps[1], { settle: '15:35', start: '15:40', end: '16:25' });
Object.assign(d.bed, { settle: '20:45', start: '20:58' });
d.night = [{ t: '3:16', note: 'kojenie' }, { t: '5:13', note: '' }];

const c = calc(d);
// Hodnoty, ktoré dopočítala tabuľka poradkyne:
assert.equal(fmt(c.s[0]), '0:35');
assert.equal(fmt(c.bo[0]), '3:05');
assert.equal(fmt(c.s[1]), '0:45');
assert.equal(fmt(c.bo[1]), '2:55');
assert.equal(fmt(c.bo[2]), '4:33');
assert.equal(fmt(c.naps), '1:20');
assert.equal(fmt(c.day), '11:53');
assert.equal(fmt(c.awake), '10:33'); // 3:05 + 2:55 + 4:33; spánky 1:20 + bdelé 10:33 = deň 11:53
assert.equal(c.naps + c.awake, c.day);
assert.equal(dur('23:50', '0:20'), 30);

assert.equal(sheetRows(2).length, 27);
const rows = exportTSV([['2026-08-24', d], ['2026-08-25', emptyDay()]]).split('\n');
assert.equal(rows.length, 27);
assert.equal(rows[0], '24.8.\t25.8.');
assert.equal(rows[22].split('\t')[0], '3:16 (kojenie), 5:13');
assert.equal(rows[25].split('\t')[0], '11:53');

assert.equal(nextStep(emptyDay()).label, 'Zobudila sa ráno');
assert.equal(nextStep({ ...emptyDay(), wake: '7:00' }).label, 'Začínam uspávať (1. spánok)');
assert.equal(nextStep(d), null);
// 1 a 3 spánky: bdelé okná a kroky sa prispôsobia, export má blok na každý spánok.
const one = emptyDay(1); Object.assign(one, { wake: '06:30' }); Object.assign(one.naps[0], { start: '12:00', end: '14:00' });
one.bed.start = '19:00';
const c1 = calc(one);
assert.deepEqual([c1.bo.length, fmt(c1.bo[0]), fmt(c1.bo[1]), fmt(c1.naps)], [2, '5:30', '5:00', '2:00']);
assert.equal(nextStep({ ...emptyDay(3), wake: '7:00', naps: emptyDay(3).naps }).label, 'Začínam uspávať (1. spánok)');
const three = emptyDay(3); three.wake = '7:00'; three.naps.forEach((n, i) => Object.assign(n, { start: `${9 + i * 3}:00`, end: `${10 + i * 3}:00` }));
assert.equal(nextStep(three).label, 'Začínam večerné uspávanie');
assert.equal(fmt(calc(three).bo[3]), '');
assert.equal(exportTSV([['2026-08-24', three], ['2026-08-25', one]]).split('\n').length, 27 + 8);
assert.equal(exportTSV([['2026-08-24', one]]).split('\n').length, 27); // 1 spánok sa zarovná na tabuľku s 2 spánkami
// Čas douspania sa pridá k spôsobu douspania v riadku tabuľky.
const ds = emptyDay(); Object.assign(ds.naps[0], { wakeNote: 'kojenie', resettle: '10:20' });
assert.equal(exportTSV([['2026-08-24', ds]]).split('\n')[7], 'kojenie, douspala 10:20');
const { parseTime } = await import('./logic.js');
for (const [inp, out] of [['950', '09:50'], ['0950', '09:50'], ['9:50', '09:50'], ['9.5', '09:05'], ['7', '07:00'],
  ['2358', '23:58'], ['', ''], ['  ', ''], ['2460', null], ['25', null], ['12345', null], ['ab', null], ['0', '00:00']])
  assert.equal(parseTime(inp), out, inp);
console.log('OK – všetky testy prešli');
