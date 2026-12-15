// gSCAN (grounded SCAN, Ruis et al. 2020): compositional generalization in a 2D grounded grid world.
// Reads the transposed Markdown leaderboard table in LauraRuis/groundedSCAN README.md (rows = splits A to I,
// columns = published methods). Headline is the plain mean of each method's reported compositional splits (B to I);
// every individual split A through I is preserved as a part in percent exact match accuracy.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const FEED = 'https://raw.githubusercontent.com/LauraRuis/groundedSCAN/HEAD/README.md';

const SPLIT_KEYS: [RegExp, string, string][] = [
  [/^A:\s*Random/i, 'splitA', 'A: Random'],
  [/^B:\s*Yellow Squares/i, 'splitB', 'B: Yellow Squares'],
  [/^C:\s*Red Squares/i, 'splitC', 'C: Red Squares'],
  [/^D:\s*Novel Direction/i, 'splitD', 'D: Novel Direction'],
  [/^E:\s*Relativity/i, 'splitE', 'E: Relativity'],
  [/^F:\s*Class Inference/i, 'splitF', 'F: Class Inference'],
  [/^G:\s*Adverb k=1\b/i, 'splitGk1', 'G: Adverb k=1'],
  [/^G:\s*Adverb k=5\b/i, 'splitGk5', 'G: Adverb k=5'],
  [/^G:\s*Adverb k=10\b/i, 'splitGk10', 'G: Adverb k=10'],
  [/^G:\s*Adverb k=50\b/i, 'splitGk50', 'G: Adverb k=50'],
  [/^H:\s*Adverb to Verb/i, 'splitH', 'H: Adverb to Verb'],
  [/^I:\s*Length/i, 'splitI', 'I: Length'],
];

const CITATION_NAMES: Record<string, { model: string; submitter: string; date: string; link: string }> = {
  Baseline: { model: 'Multimodal Seq2Seq Baseline (Ruis et al., 2020)', submitter: 'Ruis et al.', date: '2020-03-11', link: 'https://arxiv.org/abs/2003.05161' },
  GECA: { model: 'GECA (Andreas, 2020)', submitter: 'Andreas', date: '2020-03-11', link: 'https://arxiv.org/abs/2003.05161' },
  '[1]': { model: 'Compositional Networks (Kuo et al., 2020)', submitter: 'Kuo et al.', date: '2020-08-06', link: 'https://arxiv.org/pdf/2008.02742.pdf' },
  '[2]': { model: 'Heinze-Deml & Bouchacourt (2020)', submitter: 'Heinze-Deml and Bouchacourt', date: '2020-09-29', link: 'https://arxiv.org/pdf/2009.13962.pdf' },
  '[3]': { model: 'Language Conditioned Embedding (Gao et al., 2020)', submitter: 'Gao et al.', date: '2020-10-25', link: 'https://www.aclweb.org/anthology/2020.aacl-main.49.pdf' },
  '[4]': { model: 'Auxiliary Sequence Prediction Transformer (Jiang & Bansal, 2021)', submitter: 'Jiang and Bansal', date: '2021-09-30', link: 'https://arxiv.org/pdf/2109.15256.pdf' },
  '[5]': { model: 'Dual-System Neuro-Symbolic (Nye et al., 2021)', submitter: 'Nye et al.', date: '2021-12-06', link: 'https://proceedings.neurips.cc/paper/2021/file/d3e2e8f631bd9336ed25b8162aef8782-Paper.pdf' },
  '[6]': { model: 'Systematic Generalization Transformer (Qiu et al., 2021)', submitter: 'Qiu et al.', date: '2021-09-25', link: 'https://arxiv.org/pdf/2109.12243.pdf' },
};

const board: Leaderboard = {
  benchmark: 'gscan',
  url: 'https://github.com/LauraRuis/groundedSCAN#leaderboard',
  feed: FEED,
  headline: 'The README reports per-split exact match accuracies with no overall average, so the headline is the plain mean across each method’s reported compositional splits (B through I).',
  terms: 'The MIT-licensed gSCAN repository welcomes new published results by pull request. The table does not define the ± statistic.',
  parts: Object.fromEntries(SPLIT_KEYS.map(([, k, name]) => [k, { name, group: 'Split', unit: '%' as const, better: 'higher' as const }])),
  stats: Object.fromEntries(SPLIT_KEYS.map(([, k, label]) => [k + 'Spread', { name: label + ' (reported ±)', unit: '%' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find((t) => t[0]?.some((c) => c === 'Baseline') && t.some((r) => /A:\s*Random/i.test(r[0] ?? '')));
    if (!table) throw new Error('gSCAN leaderboard table not found');
    const cols = table[0].slice(1).map((c) => c.trim());
    if (new Set(cols).size !== cols.length || Object.keys(CITATION_NAMES).some(name => !cols.includes(name))) {
      throw new Error('gSCAN missing or duplicate methods');
    }
    const methods = cols.map(col => {
      const known = CITATION_NAMES[col];
      if (col === 'Baseline' || col === 'GECA') return known;
      if (!/^\[\d+\]$/.test(col)) throw new Error('gSCAN unknown method reference');
      const cites = md.split(/\r?\n\s*\r?\n/).filter(t => t.trim().startsWith(col + ' '));
      const cited = /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/.exec(cites[0] || '');
      if (cites.length !== 1 || !cited || known && known.link !== cited[2]) throw new Error('gSCAN citation changed for ' + col);
      // A newly cited paper names a method, not a single foundation model.
      if (known) return known;
      const title = cited[1].replace(/\s+/g, ' ').replace(/^"|"$/g, '').trim();
      if (!title) throw new Error('gSCAN missing citation title');
      return { model: 'gSCAN ' + col + ' ' + title, link: cited[2] };
    });
    const perMethod = methods.map(info => ({ info, metrics: {} as Record<string, number>, comp: [] as number[] }));
    const seen = new Set<string>();
    for (const row of table.slice(1)) {
      const def = SPLIT_KEYS.find(([re]) => re.test(row[0] ?? ''));
      if (!def || seen.has(def[1])) throw new Error('gSCAN unknown or repeated split');
      const key = def[1];
      seen.add(key);
      // The README omits two trailing unreported cells on split I, even though it uses dashes elsewhere.
      if (row.length !== cols.length + 1 && !(key === 'splitI' && row.length === 7 && cols[5] === '[4]')) {
        throw new Error('gSCAN split width changed');
      }
      for (const [j, cell] of row.slice(1).entries()) {
        if (cell === '-') continue;
        const match = /^(\d+(?:\.\d+)?)(?:\s*\+[\\/]-\s*(\d+(?:\.\d+)?))?$/.exec(cell);
        if (!match || +match[1] > 100 || match[2] && +match[2] > 100) throw new Error('gSCAN invalid score or uncertainty');
        const method = perMethod[j];
        method.metrics[key] = +match[1];
        if (match[2] !== undefined) method.metrics[key + 'Spread'] = +match[2];
        if (key !== 'splitA') method.comp.push(+match[1]);
      }
    }
    if (seen.size !== SPLIT_KEYS.length) throw new Error('gSCAN split missing');
    return perMethod.map(({ info, metrics, comp }) => {
      if (!comp.length) throw new Error('gSCAN missing compositional results');
      const score = Math.round((comp.reduce((a, b) => a + b, 0) / comp.length) * 100) / 100;
      return { ...info, score, metrics };
    });
  },
};
export default board;
