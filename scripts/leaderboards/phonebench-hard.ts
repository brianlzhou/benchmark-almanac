// PhoneBench-Hard (arXiv:2611.41383, Sabi AI Lab): 178 everyday multi-app smartphone-agent tasks
// across 12 Android apps (Composed-Hard 66, Cross-App 112), graded by deterministic code checkers.
// Table 5 reports pass@1 (mean over up to 3 tries), pass@3, pass^3 and partial credit for 7 models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2611.41383';

// Strip LaTeXML rendering of \phantom{0} (e.g. "0 6.1" -> "6.1").
function stripPhantom(s: string): string {
  return s.trim().replace(/^0\s+(?=\d\.)/, '');
}

function parseNum(raw: string): number {
  const s = stripPhantom(raw);
  if (!/^\d+(?:\.\d+)?$/.test(s)) throw new Error(`PhoneBench unexpected number: ${raw}`);
  return Number(s);
}

function parseRateWithFrac(raw: string): { rate: number; ok: number; n: number } {
  const s = stripPhantom(raw);
  const m = s.match(/^(\d+(?:\.\d+)?)\s*\((\d+)\/(\d+)\)$/);
  if (!m) throw new Error(`PhoneBench unexpected rate/fraction cell: ${raw}`);
  const rate = Number(m[1]);
  const ok = Number(m[2]);
  const n = Number(m[3]);
  const expected = Math.round((ok / n) * 1000) / 10;
  if (Math.abs(rate - expected) > 0.11) {
    throw new Error(`PhoneBench fraction mismatch: ${rate} vs ${ok}/${n} (${expected})`);
  }
  return { rate, ok, n };
}

const board: Leaderboard = {
  benchmark: 'phonebench-hard',
  url: `${FEED}#S4.T5`,
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  parts: {
    composedHard: { name: 'Composed-Hard', unit: '%', better: 'higher', group: 'Split', note: '66 tasks (3 to 5 step requests with one cross-app hard step).' },
    crossApp: { name: 'Cross-App', unit: '%', better: 'higher', group: 'Split', note: '112 standalone cross-app hard tasks.' },
  },
  stats: {
    passAt3: { name: 'pass@3', unit: '%', better: 'higher', note: 'Share of tasks solved in at least one of three tries.' },
    pass3: { name: 'pass^3', unit: '%', better: 'higher', note: 'Share of tasks solved in all three tries.' },
    partialComposed: { name: 'Partial credit (Composed)', unit: '%', better: 'higher' },
    partialTotal: { name: 'Partial credit (Total)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const parts = html.split('id="S4.T5"');
    if (parts.length !== 2) throw new Error('PhoneBench Table 5 not found');
    const ts = paperTables(parts[1].split('</figure>')[0]);
    if (!ts.length) throw new Error('PhoneBench Table 5 parse failed');
    const g = grid(ts[0]);
    if (g.length !== 10 || !g[2].slice(0, 5).join('|').startsWith('Model|Composed-Hard (66)|Cross-App (112)|Total (178)|pass@3')) {
      throw new Error(`PhoneBench Table 5 shape changed: rows=${g.length}, hdr=${g[2]?.join('|')}`);
    }

    const rows: LeaderboardRow[] = g.slice(3).map((r) => {
      const model = r[0]
        .replace(/\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]/g, '')
        .replace(/\s+g$/, '')
        .trim();
      const ch = parseRateWithFrac(r[1]);
      const xa = parseRateWithFrac(r[2]);
      const tot = parseRateWithFrac(r[3]);
      if (ch.ok + xa.ok !== tot.ok || ch.n + xa.n !== tot.n) {
        throw new Error(`PhoneBench split sum mismatch for ${model}`);
      }
      return {
        model,
        trials: 3,
        score: tot.rate,
        metrics: {
          composedHard: ch.rate,
          crossApp: xa.rate,
          passAt3: parseNum(r[4]),
          pass3: parseNum(r[5]),
          partialComposed: parseNum(r[6]),
          partialTotal: parseNum(r[7]),
        },
      };
    });
    return checked(rows, 7);
  },
};

export default board;
