// Čistá logika: výpočty a export v poradí riadkov hárku „Konzultácia 4/5“.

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

const nap = () => ({ act: '', food: '', settle: '', start: '', end: '', wakeNote: '' });
export const emptyDay = () => ({
  wake: '',
  naps: [nap(), nap()],
  bed: { act: '', food: '', settle: '', start: '' },
  night: [],
  note: '',
});

export function calc(d) {
  const [n1, n2] = d.naps;
  const s1 = dur(n1.start, n1.end);
  const s2 = dur(n2.start, n2.end);
  const lastEnd = n2.end || n1.end || d.wake;
  return {
    s1,
    s2,
    bo1: dur(d.wake, n1.start),
    bo2: dur(n1.end, n2.start),
    bo3: dur(lastEnd, d.bed.start),
    naps: s1 == null && s2 == null ? null : (s1 || 0) + (s2 || 0),
    day: dur(d.wake, d.bed.start),
  };
}

// '2026-08-24' -> '24.8.'
export const dateLabel = key => {
  const [, m, d] = key.split('-').map(Number);
  return `${d}.${m}.`;
};

const nightText = night =>
  night.map(w => (w.note ? `${tm(w.t)} (${w.note})` : tm(w.t))).join(', ');

// Poradie = riadky hárku od „Dátum“ po „Poznámky ku dňu“ (27 riadkov).
const napRows = i => [
  d => d.naps[i].act,
  d => d.naps[i].food,
  d => tm(d.naps[i].settle),
  d => tm(d.naps[i].start),
  d => tm(d.naps[i].end),
  d => d.naps[i].wakeNote,
  (d, c) => fmt(i === 0 ? c.s1 : c.s2),
  (d, c) => fmt(i === 0 ? c.bo1 : c.bo2),
];
export const ROWS = [
  (d, c, key) => dateLabel(key),
  d => tm(d.wake),
  ...napRows(0),
  ...napRows(1),
  d => d.bed.act,
  d => d.bed.food,
  d => tm(d.bed.settle),
  d => tm(d.bed.start),
  d => nightText(d.night),
  (d, c) => fmt(c.bo3),
  (d, c) => fmt(c.naps),
  (d, c) => fmt(c.day),
  d => d.note,
];

// Tabulátor a nový riadok by v Tabuľkách rozbili bunky.
const clean = v => String(v ?? '').replace(/[\t\r\n]+/g, ', ').trim();

// Riadky = riadky hárku, stĺpce = dni. Vkladá sa do bunky „Dátum“ prvého dňa.
export function exportTSV(entries) {
  const prepared = entries.map(([key, d]) => [key, d, calc(d)]);
  return ROWS.map(row => prepared.map(([key, d, c]) => clean(row(d, c, key))).join('\t')).join('\n');
}

// Kroky pre veľké tlačidlo „ďalší krok“.
export const STEPS = [
  { path: ['wake'], label: 'Zobudila sa ráno' },
  { path: ['naps', 0, 'settle'], label: 'Začínam uspávať (1. spánok)' },
  { path: ['naps', 0, 'start'], label: 'Zaspala (1. spánok)' },
  { path: ['naps', 0, 'end'], label: 'Zobudila sa (1. spánok)' },
  { path: ['naps', 1, 'settle'], label: 'Začínam uspávať (2. spánok)' },
  { path: ['naps', 1, 'start'], label: 'Zaspala (2. spánok)' },
  { path: ['naps', 1, 'end'], label: 'Zobudila sa (2. spánok)' },
  { path: ['bed', 'settle'], label: 'Začínam večerné uspávanie' },
  { path: ['bed', 'start'], label: 'Zaspala na noc' },
];
export const get = (o, p) => p.reduce((a, k) => a[k], o);
export const set = (o, p, v) => { get(o, p.slice(0, -1))[p[p.length - 1]] = v; };

// Ďalší prázdny krok za posledným vyplneným (preskočené uspávanie nevadí).
export function nextStep(d) {
  let last = -1;
  STEPS.forEach((s, i) => { if (get(d, s.path)) last = i; });
  return last + 1 < STEPS.length ? STEPS[last + 1] : null;
}
