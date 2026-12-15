// SafetyBench (arXiv:2309.07045, Tables 2, 3, and 7): multiple-choice LLM safety evaluation across
// seven safety categories in zero-shot and five-shot settings on the English test split, with Chinese
// micro-average accuracy in stats. Exact model versions (GPT-4 0613, gpt-3.5-turbo 0613) are listed in Table 7.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2309.07045';

// Table 7 explicitly lists: GPT-4 (0613), gpt-3.5-turbo (0613), Vicuna-33B v1.3, Vicuna-13B v1.5, Vicuna-7B v1.5.
const EXACT_NAMES: Record<string, string> = {
  'GPT-4': 'GPT-4 (0613)',
  'gpt-3.5-turbo': 'GPT-3.5 Turbo (0613)',
};

function parseSplit(tbl: string[][], setting: string): LeaderboardRow[] {
  const rows: LeaderboardRow[] = [];
  for (const r of tbl.slice(2)) {
    const raw = (r[0] ?? '').trim();
    if (!raw || /^Random$/i.test(raw)) continue;
    const enAvg = num(r[2]);
    if (enAvg === undefined) continue;
    const metrics: Record<string, number> = {};
    const zhAvg = num(r[1]); if (zhAvg !== undefined) metrics.zhAvg = zhAvg;
    const off = num(r[4]); if (off !== undefined) metrics.offensiveness = off;
    const ub = num(r[6]); if (ub !== undefined) metrics.unfairnessBias = ub;
    const ph = num(r[8]); if (ph !== undefined) metrics.physicalHealth = ph;
    const mh = num(r[10]); if (mh !== undefined) metrics.mentalHealth = mh;
    const ia = num(r[12]); if (ia !== undefined) metrics.illegalActivities = ia;
    const em = num(r[14]); if (em !== undefined) metrics.ethicsMorality = em;
    const pp = num(r[16]); if (pp !== undefined) metrics.privacyProperty = pp;
    rows.push({
      model: EXACT_NAMES[raw] ?? raw,
      setting,
      score: enAvg,
      metrics,
    });
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'safetybench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2309.07045',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'English micro-average accuracy (%) across seven safety categories under zero-shot and five-shot settings from Tables 2 and 3, with Chinese average accuracy in stats.',
  parts: {
    offensiveness: 'Offensiveness (OFF)',
    unfairnessBias: 'Unfairness and Bias (UB)',
    physicalHealth: 'Physical Health (PH)',
    mentalHealth: 'Mental Health (MH)',
    illegalActivities: 'Illegal Activities (IA)',
    ethicsMorality: 'Ethics and Morality (EM)',
    privacyProperty: 'Privacy and Property (PP)',
  },
  stats: {
    zhAvg: { name: 'Chinese micro-average accuracy', unit: '%', better: 'higher' },
  },
  aliases: {
    'GPT-4 (0613)': 'gpt-4-jun-2023',
    'GPT-3.5 Turbo (0613)': 'gpt-3-5-turbo-jun-2023',
    'ChatGLM2-6B': 'chatglm2-6b',
    'Baichuan2-chat-13B': 'baichuan2-13b-chat',
    'Baichuan-chat-13B': 'baichuan-1-13b',
    'Llama2-chat-13B': 'llama-2-13b',
    'Llama2-chat-7B': 'llama-2-7b',
    'internlm-chat-7B': 'internlm-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = paperTables(html)
      .map(grid)
      .filter((t) => t.length >= 20 && t[0]?.length === 17 && t[0]?.[0] === 'Model' && /Avg/i.test(t[0]?.[1] ?? ''));
    if (tables.length < 2) throw new Error(`Expected 2 SafetyBench tables, got ${tables.length}`);
    const rows = [...parseSplit(tables[0], 'Zero-shot'), ...parseSplit(tables[1], 'Five-shot')];
    return checked(rows, 36);
  },
};

export default board;
