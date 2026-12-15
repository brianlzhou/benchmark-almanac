// GeoLaux evaluates multimodal LLMs on geometric problem solving with auxiliary line construction across 1 to 24 reasoning steps.
// Reads Table 4 from the GeoLaux arXiv HTML paper, using Overall AVG ACS (%) as headline with PCS, PQS, and step-bucket ACS in metrics.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2508.06226';
const cleanNum = (s: string | undefined) => num((s ?? '').replace(/^0\s+(?=\d)/, '').trim());

const board: Leaderboard = {
  benchmark: 'geolaux',
  url: 'https://arxiv.org/abs/2508.06226',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Overall average Answer Correctness Score (ACS %) from Table 4, with Process Correctness Score (PCS) and Process Quality Score (PQS) in stats.',
  parts: {
    steps1to4: '1 to 4 steps (ACS)',
    steps5to8: '5 to 8 steps (ACS)',
    steps9to12: '9 to 12 steps (ACS)',
    steps13to24: '13 to 24 steps (ACS)',
  },
  stats: {
    pcs: { name: 'Process Correctness Score (PCS)', unit: '%', better: 'higher' },
    pqs: { name: 'Process Quality Score (PQS)', unit: '%', better: 'higher' },
  },
  aliases: {
    'QvQ-72B': 'qvq-72b-preview',
    'GLM-4.1V-9B-T': 'glm-4-1v-9b-thinking',
    'Qwen3-VL-32B-T': 'qwen3-vl-32b-thinking',
    'Qwen3-VL-32B': 'qwen3-vl-32b-instruct',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'InternVL3-8B': 'internvl3-8b',
    'InternVL3-78B': 'internvl3-78b',
    'InternVL3.5-8B': 'internvl3-5-8b',
    'InternVL3.5-38B': 'internvl3-5-38b',
    'Claude-3.7': 'claude-3-7-sonnet',
    'Claude-4.5': 'claude-sonnet-4-5',
    'Claude-4.5-T': 'claude-sonnet-4-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find((t) => t[0]?.[0] === 'Model' && t[0]?.includes('Overall AVG') && t[1]?.includes('PQS'));
    if (!table) throw new Error('GeoLaux Table 4 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      if (!r[0] || r[0] === r[1]) continue;
      const raw = r[0].replace(/\*$/, '').trim();
      const dataset = r[1]?.trim();
      const acs = cleanNum(r[11]);
      if (!raw || acs === undefined) continue;
      const isThinkingSuffix = /-T$/.test(raw);
      const setting = [isThinkingSuffix ? 'thinking' : null, dataset && dataset !== 'all' ? `${dataset} subset` : null].filter(Boolean).join(', ') || undefined;
      const metrics: Record<string, number> = {};
      const s1 = cleanNum(r[2]); if (s1 !== undefined) metrics.steps1to4 = s1;
      const s5 = cleanNum(r[4]); if (s5 !== undefined) metrics.steps5to8 = s5;
      const s9 = cleanNum(r[6]); if (s9 !== undefined) metrics.steps9to12 = s9;
      const s13 = cleanNum(r[8]); if (s13 !== undefined) metrics.steps13to24 = s13;
      const pcs = cleanNum(r[12]); if (pcs !== undefined) metrics.pcs = pcs;
      const pqs = cleanNum(r[13]); if (pqs !== undefined) metrics.pqs = pqs;
      rows.push({ model: raw, ...(setting ? { setting } : {}), score: acs, metrics });
    }
    return checked(rows, 20);
  },
};

export default board;
