// Čistá logika: výpočty a export v poradí riadkov hárku „Konzultácia 4/5“ (pri 2 spánkoch presne 27 riadkov).

export const toMin = t => {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};

// Rozdiel b − a v minútach; cez polnoc sa pripočíta deň.
export const dur = (a, b) => {
  const x = toMin(a), y = toMin(b);
  if (x == null || y == null) return null;
  const d = y - x;
  return d < 0 ? d + 1440 : d;
};

export const fmt = m => (m == null ? '' : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`);
// Ručne napísaný čas -> 'HH:MM'. '950'/'0950'/'9:50'/'9.50' -> '09:50', '7' -> '07:00',
// prázdne -> '', neplatné -> null.
export function parseTime(str) {
  const s = String(str ?? '').trim();
  if (!s) return '';
  let h, m;
  const parts = s.split(/[:.,\s]+/);
  if (parts.length === 2 && /^\d{1,2}$/.test(parts[0]) && /^\d{1,2}$/.test(parts[1])) [h, m] = parts.map(Number);
  else if (/^\d{1,4}$/.test(s)) [h, m] = s.length <= 2 ? [+s, 0] : [+s.slice(0, -2), +s.slice(-2)];
  else return null;
  if (h > 23 || m > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// '09:05' -> '9:05' (formát ako v tabuľke)
export const tm = t => fmt(toMin(t));

export const MIN_NAPS = 1, MAX_NAPS = 5;
export const emptyNap = () => ({ act: '', food: '', settle: '', start: '', end: '', wakeNote: '', resettle: '' });
export const emptyDay = (napCount = 2) => ({
  wake: '',
  naps: Array.from({ length: napCount }, emptyNap),
  bed: { act: '', food: '', settle: '', start: '' },
  night: [],
  note: '',
});

const sum = xs => { const k = xs.filter(x => x != null); return k.length ? k.reduce((a, b) => a + b, 0) : null; };

// s[i] = dĺžka i-teho spánku; bo[i] = bdelé okno pred i-tym spánkom, bo[naps.length] = posledné pred nocou.
export function calc(d) {
  const s = d.naps.map(n => dur(n.start, n.end));
  const bo = d.naps.map((n, i) => dur(i ? d.naps[i - 1].end : d.wake, n.start));
  const lastEnd = [...d.naps].reverse().find(n => n.end)?.end || d.wake;
  bo.push(dur(lastEnd, d.bed.start));
  // awake = súčet známych bdelých okien (cez deň od budíčka po zaspatie na noc).
  return { s, bo, naps: sum(s), awake: sum(bo), day: dur(d.wake, d.bed.start) };
}

// '2026-08-24' -> '24.8.'
export const dateLabel = key => {
  const [, m, d] = key.split('-').map(Number);
  return `${d}.${m}.`;
};

const nightText = night =>
  night.map(w => (w.note ? `${tm(w.t)} (${w.note})` : tm(w.t))).join(', ');

// Poradie = riadky hárku od „Dátum“ po „Poznámky ku dňu“; blok 8 riadkov sa opakuje pre každý spánok.
const napRows = i => [
  d => d.naps[i]?.act,
  d => d.naps[i]?.food,
  d => tm(d.naps[i]?.settle),
  d => tm(d.naps[i]?.start),
  d => tm(d.naps[i]?.end),
  // Riadok „Prebudenie a spôsob douspania“: spôsob + čas douspania (resettle chýba v starších záznamoch).
  d => [d.naps[i]?.wakeNote, d.naps[i]?.resettle && 'douspala ' + tm(d.naps[i].resettle)].filter(Boolean).join(', '),
  (d, c) => fmt(c.s[i]),
  (d, c) => fmt(c.bo[i]),
];
export const rows = napCount => [
  (d, c, key) => dateLabel(key),
  d => tm(d.wake),
  ...Array.from({ length: napCount }, (_, i) => napRows(i)).flat(),
  d => d.bed.act,
  d => d.bed.food,
  d => tm(d.bed.settle),
  d => tm(d.bed.start),
  d => nightText(d.night),
  (d, c) => fmt(c.bo[d.naps.length]),
  (d, c) => fmt(c.naps),
  (d, c) => fmt(c.day),
  d => d.note,
];

// Tabulátor a nový riadok by v Tabuľkách rozbili bunky.
const clean = v => String(v ?? '').replace(/[\t\r\n]+/g, ', ').trim();

// Riadky = riadky hárku, stĺpce = dni. Vkladá sa do bunky „Dátum“ prvého dňa.
export function exportTSV(entries) {
  const prepared = entries.map(([key, d]) => [key, d, calc(d)]);
  const n = Math.max(2, ...entries.map(([, d]) => d.naps.length));
  return rows(n).map(row => prepared.map(([key, d, c]) => clean(row(d, c, key))).join('\t')).join('\n');
}

// Kroky pre veľké tlačidlo „ďalší krok“ podľa počtu spánkov v dni.
export const steps = napCount => [
  { path: ['wake'], label: 'Zobudila sa ráno' },
  ...Array.from({ length: napCount }, (_, i) => [
    { path: ['naps', i, 'settle'], label: `Začínam uspávať (${i + 1}. spánok)` },
    { path: ['naps', i, 'start'], label: `Zaspala (${i + 1}. spánok)` },
    { path: ['naps', i, 'end'], label: `Zobudila sa (${i + 1}. spánok)` },
  ]).flat(),
  { path: ['bed', 'settle'], label: 'Začínam večerné uspávanie' },
  { path: ['bed', 'start'], label: 'Zaspala na noc' },
];
export const get = (o, p) => p.reduce((a, k) => a[k], o);
export const set = (o, p, v) => { get(o, p.slice(0, -1))[p[p.length - 1]] = v; };

// Ďalší prázdny krok za posledným vyplneným (preskočené uspávanie nevadí).
export function nextStep(d) {
  const all = steps(d.naps.length);
  let last = -1;
  all.forEach((s, i) => { if (get(d, s.path)) last = i; });
  return last + 1 < all.length ? all[last + 1] : null;
}
