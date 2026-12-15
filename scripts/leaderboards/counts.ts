// COUNTS benchmarks object detectors and multimodal LLMs under natural distribution shifts.
// Appendix Table 12 reports Visual Grounding overall selection accuracy (0 to 1, converted to percent) across five distribution-shift settings; Setting 1 zero-shot is the headline with Settings 2 to 5 zero-shot in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2504.10158v1';
const r2 = (v: number) => Math.round(v * 100) / 100;

function normalizeModel(raw: string): string {
  const s = raw.replace(/\s*\[\s*\d+\s*\]/g, '').trim();
  if (/^groundingLMM$/i.test(s)) return 'GLaMM';
  if (/^Qwen$/i.test(s)) return 'Qwen2-VL';
  return s;
}

const board: Leaderboard = {
  benchmark: 'counts',
  static: 'paper',
  url: 'https://arxiv.org/abs/2504.10158',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2504.10158 with robots.txt allowing HTML access.',
  headline: 'Visual Grounding zero-shot overall selection accuracy (%) on Setting 1 from Appendix Table 12, with zero-shot accuracy on distribution-shift Settings 2 to 5 in stats.',
  stats: {
    setting2: { name: 'Setting 2 zero-shot accuracy', unit: '%', better: 'higher' },
    setting3: { name: 'Setting 3 zero-shot accuracy', unit: '%', better: 'higher' },
    setting4: { name: 'Setting 4 zero-shot accuracy', unit: '%', better: 'higher' },
    setting5: { name: 'Setting 5 zero-shot accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Setting' && g[0]?.[1] === 'Model' && g[0]?.[12] === 'Overall' && g.length >= 40);
    if (!t) throw new Error('COUNTS full Visual Grounding table not found');

    const byModel = new Map<string, Record<string, number>>();
    let currentSetting = '';
    for (const r of t.slice(2)) {
      const sCell = (r[0] ?? '').trim();
      if (sCell) currentSetting = sCell;
      const model = normalizeModel(r[1] ?? '');
      const ice = (r[2] ?? '').trim();
      const overall = num(r[12]);
      if (!model || !currentSetting || overall === undefined || ice !== '0') continue;
      const rec = byModel.get(model) ?? {};
      rec[currentSetting] = r2(overall * 100);
      byModel.set(model, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (rec['1'] === undefined) continue;
      const metrics: Record<string, number> = {};
      if (rec['2'] !== undefined) metrics.setting2 = rec['2'];
      if (rec['3'] !== undefined) metrics.setting3 = rec['3'];
      if (rec['4'] !== undefined) metrics.setting4 = rec['4'];
      if (rec['5'] !== undefined) metrics.setting5 = rec['5'];
      rows.push({ model, score: rec['1'], metrics });
    }
    return checked(rows, 7);
  },
};

export default board;
