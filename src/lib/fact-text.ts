// How a fact from a benchmark's paper reads on a page: "198 questions", "Over 10,000 evaluation items", "64.8%".
// Kept free of data imports so scripts and tests can use it.

export interface CountFact {
  n: number;
  unit?: string;
  approx?: 'over' | 'about' | 'up to';
}

const APPROX = { over: 'Over', about: 'About', 'up to': 'Up to' } as const;

/** A count with its noun, and the paper's own hedge when it gave one: "Over 10,000 evaluation items". */
export function countText(f: CountFact): string {
  const n = f.n.toLocaleString('en-US');
  const body = f.unit ? `${n} ${f.unit}` : n;
  return f.approx ? `${APPROX[f.approx]} ${body}` : body;
}

/** A score in the paper's own unit: "64.8%", "93.4 F1". A bare "score" or "points" adds nothing, so it is left off. */
export function scoreText(f: { score: number; unit: string }): string {
  const v = String(f.score);
  if (f.unit === '%') return `${v}%`;
  if (/^(score|points?)$/i.test(f.unit)) return v;
  return f.unit.startsWith('%') ? `${v}${f.unit}` : `${v} ${f.unit}`;
}

/** Who the human score is from, as a short phrase, or nothing when the paper doesn't say. */
export function humanWho(who: string, n?: number): string {
  const names: Record<string, string> = {
    experts: 'experts',
    crowd: 'crowd workers',
    students: 'students',
    authors: 'the authors',
    annotators: 'annotators',
    professionals: 'professionals',
    mixed: 'a mixed group',
  };
  const w = names[who];
  if (!w) return n ? `${n.toLocaleString('en-US')} people` : '';
  return n && who !== 'authors' && who !== 'mixed' ? `${n.toLocaleString('en-US')} ${w}` : w;
}

/** A long count in three figures: 4,298 stays, 69,531 becomes "69.5K". */
export function citedText(n: number): string {
  if (n < 10000) return n.toLocaleString('en-US');
  if (n < 1e6) return `${(n / 1000).toFixed(n < 100000 ? 1 : 0).replace(/\.0$/, '')}K`;
  return `${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
}

/** A parameter count in three figures: 73.3B, 8B, 135M. */
export function paramsText(n: number): string {
  const short = (v: number, s: string) => `${v >= 100 ? Math.round(v) : Number(v.toFixed(1))}${s}`;
  if (n >= 1e12) return short(n / 1e12, 'T');
  if (n >= 1e9) return short(n / 1e9, 'B');
  if (n >= 1e6) return short(n / 1e6, 'M');
  return n.toLocaleString('en-US');
}

/** A token count the way makers write it: 131,072 is 131K, 1,048,576 and 1,000,000 are 1M. */
export function tokensText(n: number): string {
  if (n >= 1e6) return `${Number((n / (n % 1024 === 0 && n % 1000 !== 0 ? 1048576 : 1e6)).toFixed(1))}M`;
  if (n >= 1000) return `${Math.round(n / (n % 1024 === 0 && n % 1000 !== 0 ? 1024 : 1000))}K`;
  return String(n);
}

const LICENSES: Record<string, string> = {
  'apache-2.0': 'Apache 2.0',
  mit: 'MIT',
  'bsd-3-clause': 'BSD 3-Clause',
  'cc-by-4.0': 'CC BY 4.0',
  'cc-by-nc-4.0': 'CC BY-NC 4.0',
  'cc-by-sa-4.0': 'CC BY-SA 4.0',
  'cc-by-nc-sa-4.0': 'CC BY-NC-SA 4.0',
  'cc0-1.0': 'CC0',
  openrail: 'OpenRAIL',
  'openrail++': 'OpenRAIL++',
  'gpl-3.0': 'GPL 3.0',
  'agpl-3.0': 'AGPL 3.0',
  gemma: 'Gemma Terms of Use',
};
/** A license id in its usual written form: "apache-2.0" is "Apache 2.0". A name we don't know stays as written. */
export function licenseText(name: string): string {
  const id = name.toLowerCase();
  if (LICENSES[id]) return LICENSES[id];
  const cc = /^cc-(by(?:-nc)?(?:-nd|-sa)?)-(\d\.\d)$/.exec(id);
  if (cc) return `CC ${cc[1].toUpperCase()} ${cc[2]}`;
  const llama = /^llama(\d(?:\.\d)?)$/.exec(id);
  if (llama) return `Llama ${llama[1]} Community License`;
  return name;
}
