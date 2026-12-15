// Agent2 RL-Bench tests whether coding agents can engineer RL post-training pipelines in 12 hours.
// Table 2 reports average percentage-point improvement over the base model across six tasks, averaged over four runs.
// Table 17 provides run-to-run standard deviations for the same system and driver configurations.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2604.10547';

function normalizeDriver(raw: string): string {
  const s = raw.trim();
  if (/^2\.5-flash$/i.test(s)) return 'Gemini 2.5 Flash (snapshot unspecified)';
  if (/^Opus 4\.6$/i.test(s)) return 'Claude Opus 4.6';
  if (/^Sonnet 4\.5$/i.test(s)) return 'Claude Sonnet 4.5';
  return s;
}

const board: Leaderboard = {
  benchmark: 'agent2-rl-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.10547',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2604.10547 with robots.txt allowing HTML access.',
  harnesses: 'system',
  parts: {
    gsm8k: { name: 'GSM8K', unit: '%', better: 'higher' },
    humaneval: { name: 'HumanEval', unit: '%', better: 'higher' },
    alpacaeval: { name: 'AlpacaEval', unit: '%', better: 'higher' },
    alfworld: { name: 'ALFWorld', unit: '%', better: 'higher' },
    webshop: { name: 'WebShop', unit: '%', better: 'higher' },
    deepsearchqa: { name: 'DeepSearchQA', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const main = ts.find((g) => g[1]?.[0] === 'System' && g[1]?.[1] === 'Driver' && g[1]?.[8]?.includes('Avg'));
    if (!main) throw new Error('Agent2 RL-Bench Table 2 not found');

    const stdTable = ts.find((g) => g[0]?.[0] === 'System' && g[0]?.[1] === 'Driver' && g[0]?.[8]?.includes('Avg'));
    const stdMap = new Map<string, number>();
    if (stdTable) {
      let panel = '';
      for (const r of stdTable.slice(1)) {
        const sys = (r[0] ?? '').trim();
        if (/^Panel A\b/i.test(sys)) { panel = 'A'; continue; }
        if (/^Panel B\b/i.test(sys)) { panel = 'B'; continue; }
        const drv = (r[1] ?? '').trim();
        const sd = num(r[8]);
        if (panel && sys && drv && sd !== undefined) stdMap.set(`${panel}|${sys}|${drv}`, sd);
      }
    }

    const rows: LeaderboardRow[] = [];
    let setting = '';
    let panel = '';
    for (const r of main.slice(2)) {
      const sys = (r[0] ?? '').trim();
      if (/^Panel A\b/i.test(sys)) { panel = 'A'; setting = 'Qwen2.5-7B-Instruct, 12h budget'; continue; }
      if (/^Panel B\b/i.test(sys)) { panel = 'B'; setting = 'Qwen3-8B-Base, 12h budget'; continue; }
      const drv = (r[1] ?? '').trim();
      if (!sys || !drv || /^Baseline$/i.test(sys) || /^N\/A$/i.test(drv)) continue;
      const score = num(r[8]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const keys = ['gsm8k', 'humaneval', 'alpacaeval', 'alfworld', 'webshop', 'deepsearchqa'];
      for (let i = 0; i < keys.length; i++) {
        const v = num(r[i + 2]);
        if (v !== undefined) metrics[keys[i]] = v;
      }
      const sd = stdMap.get(`${panel}|${sys}|${drv}`);
      if (sd !== undefined) metrics.std = sd;
      rows.push({
        model: normalizeDriver(drv),
        harness: sys,
        setting,
        trials: 4,
        score,
        metrics,
      });
    }
    return checked(rows, 9);
  },
};

export default board;
