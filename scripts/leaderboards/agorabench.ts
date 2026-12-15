import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2412.03679';

export default {
  benchmark: 'agorabench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Tables 2, 3, and 8 of arXiv:2412.03679 (Kim et al., CMU/KAIST, 2024).',
  headline: 'Overall AgoraBench Performance Gap Recovered (PGR, %) across nine data-generation settings from Table 3 of arXiv:2412.03679, with Instance Generation, Response Generation, and Quality Enhancement averages from Table 2 in parts.',
  aliases: {
    'GPT-4o': 'gpt-4o-aug-2024',
    'GPT-4o-mini': 'gpt-4o-mini',
    'Claude-3.5-Sonnet': 'claude-3-5-sonnet',
    'Llama-3.1-405B': 'llama-3-1-405b',
    'Llama-3.1-70B': 'llama-3-1-70b-instruct',
    'Llama-3.1-8B': 'llama-3-1-8b',
  },
  parts: {
    instanceGen: 'Instance Generation Avg (PGR)',
    responseGen: 'Response Generation Avg (PGR)',
    qualityEnh: 'Quality Enhancement Avg (PGR)',
  },
  stats: {
    evaluationMaxNewTokens: { name: 'Evaluation limit on new tokens', unit: 'tokens', note: 'Table 6 specifies the inference limit for evaluating generators and student models.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t2 = tables.find(
      (g) => g.length >= 8 && /Instance Generation/i.test(g[0]?.[1] ?? '') && /Response Generation/i.test(g[0]?.[5] ?? '') && /Quality Enhancement/i.test(g[0]?.[9] ?? ''),
    );
    const t3 = tables.find(
      (g) => g.length >= 8 && /Data Generator/i.test(g[0]?.[0] ?? '') && g.some((r) => /Bench/i.test(r[4] ?? '')) && g.some((r) => /^GPT-4o$/i.test(r[0] ?? '')),
    );
    if (!t2 || !t3) throw new Error('agorabench: Table 2 or Table 3 not found');
    const partsMap = new Map<string, Record<string, number>>();
    for (const r of t2.slice(2)) {
      const m = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      const ig = num(r[4]);
      const rg = num(r[8]);
      const qe = num(r[12]);
      if (m && ig !== undefined && rg !== undefined && qe !== undefined) {
        partsMap.set(m, { instanceGen: ig, responseGen: rg, qualityEnh: qe });
      }
    }
    const inference = tables.find((g) => g[0]?.[0] === 'Inference Hyper-parameter');
    const limit = inference?.find((r) => r[0] === 'Max New Tokens')?.[1] ?? '';
    const evaluationMaxNewTokens = /^\d+$/.test(limit) ? Number(limit) : undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of t3) {
      const model = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      const score = num(r[4]);
      if (!model || score === undefined || /Data Generator/i.test(model)) continue;
      const parts = partsMap.get(model);
      const metrics = evaluationMaxNewTokens === undefined ? parts : { ...parts, evaluationMaxNewTokens };
      rows.push({ model, score, ...(metrics ? { metrics } : {}) });
    }
    if (rows.length !== 6) throw new Error(`agorabench: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
