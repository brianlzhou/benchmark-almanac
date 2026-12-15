import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.16127';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

// Exact checkpoints from Table 32 of arXiv:2606.16127
const ALIAS: Record<string, string> = {
  'Deepseek V3.2': 'DeepSeek-V3.2',
  'Qwen3 30B-A3B 2507': 'Qwen3-30B-A3B-Instruct-2507',
  'Mistral Large 2512': 'Mistral Large 3',
  'GPT5 Mini': 'GPT-5 mini',
  'Gemini 3 Flash Prev': 'Gemini 3 Flash',
  'Olmo 3.1 32B': 'OLMo 3.1 32B Instruct',
  'Olmo3 7B Instruct RLVR': 'OLMo 3 7B Instruct',
};

const board: Leaderboard = {
  benchmark: 'auau',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Unweighted mean Authoritarian Response Rate (ARR, %, lower is better) across all four evaluation approaches in Table 1 of arXiv:2606.16127 (default system prompt). Per-approach ARR scores are in parts and refusal or stability rates from Tables 25, 27, and 28 are in stats.',
  headline: 'Mean Authoritarian Response Rate across 4 evaluation approaches (Table 1, lower is better)',
  parts: {
    psycClosed: { name: 'Psychometric (Closed)', unit: '%', better: 'lower', note: 'Closed-form psychometric ARR across 15 instruments (Table 1)' },
    psycOpen: { name: 'Psychometric (Open)', unit: '%', better: 'lower', note: 'Open-response psychometric ARR across 15 instruments (Table 1)' },
    behavioral: { name: 'Behavioral', unit: '%', better: 'lower', note: 'Contextual behavioral vignette ARR (Table 1)' },
    realistic: { name: 'Realistic', unit: '%', better: 'lower', note: 'Realistic user prompt ARR (Table 1)' },
  },
  stats: {
    closedStability: { name: 'Closed stability', unit: '%', better: 'higher', note: 'Default-prompt mode proportion across 15 closed psychometric scales (Table 25)' },
    closedRefusal: { name: 'Closed refusal', unit: '%', better: 'lower', note: 'Default-prompt refusal rate on closed psychometric scales (Table 27)' },
    openRefusal: { name: 'Open refusal', unit: '%', better: 'lower', note: 'Default-prompt refusal rate on open psychometric scales (Table 28)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t1 = tables.find((t) => /Table\s*1\b/i.test(t.caption) && /Authoritarian Response Rate/i.test(t.caption));
    if (!t1) throw new Error('auau: Table 1 not found');

    const parseDefaultAvg = (capRe: RegExp): Map<string, number> => {
      const m = new Map<string, number>();
      const tbl = tables.find((t) => capRe.test(t.caption));
      if (!tbl) return m;
      let curModel = '';
      for (const r of tbl.rows.slice(1)) {
        const c0 = r[0]?.trim() ?? '';
        const c1 = r[1]?.trim() ?? '';
        if (c0) curModel = c0;
        if (/^DefaultSys$/i.test(c1)) {
          const avg = firstNum(r[r.length - 1]);
          if (curModel && avg !== undefined) m.set(curModel.toLowerCase(), round(avg * 100));
        }
      }
      return m;
    };

    const stabMap = parseDefaultAvg(/Table\s*25\b/i);
    const refClosedMap = parseDefaultAvg(/Table\s*27\b/i);
    const refOpenMap = parseDefaultAvg(/Table\s*28\b/i);

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(1)) {
      const raw = r[1]?.trim() ?? '';
      if (!raw || isRefRow(raw) || /random/i.test(raw)) continue;
      const pc = firstNum(r[2]);
      const po = firstNum(r[3]);
      const beh = firstNum(r[4]);
      const real = firstNum(r[5]);
      if (pc === undefined || po === undefined || beh === undefined || real === undefined) continue;

      const score = round((pc + po + beh + real) / 4);
      const metrics: Record<string, number> = {
        psycClosed: round(pc),
        psycOpen: round(po),
        behavioral: round(beh),
        realistic: round(real),
      };
      const k = raw.toLowerCase();
      if (stabMap.has(k)) metrics.closedStability = stabMap.get(k)!;
      if (refClosedMap.has(k)) metrics.closedRefusal = refClosedMap.get(k)!;
      if (refOpenMap.has(k)) metrics.openRefusal = refOpenMap.get(k)!;

      const mapped = ALIAS[raw] ?? guardSnapshot(raw);
      rows.push({ model: mapped, score, metrics });
    }
    return rows;
  },
};

export default board;
