// SwingArena (arXiv:2505.23932, Tables 1 and 2): competitive multi-language code generation and review
// arena reporting Best@3 (%) across C++, Go, Rust, and Python for four frontier LLM families.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.23932';
const pct = (v: number) => Math.round(v * 1000) / 10;

// Paper identifies these four models only as Gemini-2.0, DeepSeek-V3, GPT-4o, and Claude-3.5 without snapshots.
const EXACT_GUARD: Record<string, string> = {
  'Gemini': 'Gemini-2.0 (snapshot unspecified)',
  'DeepSeek': 'DeepSeek-V3 (snapshot unspecified)',
  'GPT-4o': 'GPT-4o (snapshot unspecified)',
  'Claude': 'Claude-3.5 (snapshot unspecified)',
};

// Table 1 uses the same four submitter labels as Table 2. Appendix A uses
// DeepSeek for a different model, DeepSeek Coder V2 Lite, in Table 4.
const reviewers: Record<string, string> = { gpt4o: 'GPT-4o', claude: 'Claude', gemini: 'Gemini', deepseek: 'DeepSeek' };
const rates = ['RPR', 'SPR', 'Win Rate'];

const board: Leaderboard = {
  benchmark: 'swingarena',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.23932',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Average Best@3 success rate (%) across C++, Go, Rust, and Python from Table 2.',
  parts: {
    cpp: 'C++',
    go: 'Go',
    rust: 'Rust',
    python: 'Python',
  },
  stats: Object.fromEntries(Object.entries(reviewers).flatMap(([key, label]) =>
    rates.map((rate) => [key + rate.replace(' ', ''), {
      name: rate + ' against ' + label, unit: '%',
      note: 'Table 1 gives this rate for the row model as submitter with ' + label + ' as reviewer.',
    }]))),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = paperTables(html).map(grid);
    const pairs = tables.find((t) => t.length === 17 && t[0]?.join('|') === 'Matchup|Submitter|Reviewer|RPR|SPR|Win Rate');
    if (!pairs) throw new Error('SwingArena Table 1 not found');
    const tbl = tables
      .find((t) => t.length === 5 && t[0]?.[0] === 'Model' && t[0]?.[1] === 'Average' && t[0]?.[2] === 'C++' && t[0]?.[5] === 'Python');
    if (!tbl) throw new Error('SwingArena Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const avg = num(r[1]);
      if (!raw || avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const cpp = num(r[2]); if (cpp !== undefined) metrics.cpp = pct(cpp);
      const go = num(r[3]); if (go !== undefined) metrics.go = pct(go);
      const rust = num(r[4]); if (rust !== undefined) metrics.rust = pct(rust);
      const py = num(r[5]); if (py !== undefined) metrics.python = pct(py);
      for (const [key, reviewer] of Object.entries(reviewers)) {
        const pair = pairs.slice(1).filter((p) => p[1] === raw && p[2] === reviewer);
        if (pair.length !== 1 || pair[0][0] !== raw + ' vs ' + reviewer)
          throw new Error('SwingArena: ambiguous matchup for ' + raw);
        for (const [i, rate] of rates.entries()) {
          const value = pair[0][3 + i];
          if (!/^(?:0\.\d{2}|1\.00)$/.test(value)) throw new Error('SwingArena: invalid ' + rate);
          metrics[key + rate.replace(' ', '')] = pct(Number(value));
        }
      }
      rows.push({
        model: EXACT_GUARD[raw] ?? raw,
        score: pct(avg),
        metrics,
      });
    }
    return checked(rows, 4);
  },
};

export default board;
