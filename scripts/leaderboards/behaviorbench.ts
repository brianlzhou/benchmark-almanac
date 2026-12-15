import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.02798';

const MODEL_ALIAS: Record<string, string> = {
  'gpt-5_4': 'GPT-5.4',
  'gpt-5_4-mini': 'GPT-5.4-mini',
  'gpt-5_4-nano': 'GPT-5.4-nano',
  'claude_opus_4': 'Claude Opus 4',
  'claude_3_7_sonnet': 'Claude 3.7 Sonnet',
  'gemma3_12b_it': 'Gemma 3 12B IT',
  'gemma3_27b_it': 'Gemma 3 27B IT',
  'gpt_oss_20b': 'gpt-oss-20b',
  'llama4_scout_17b_16e_instruct': 'Llama 4 Scout',
  'ministral_3_14b_instruct_2512': 'Ministral-3-14B-Instruct-2512',
  'nemotron_nano_30b_a3b_bf16': 'Nemotron-3-Nano-30B-A3B',
};

const board: Leaderboard = {
  benchmark: 'behaviorbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Tables 2 and 3 from the BehaviorBench paper (arXiv:2606.02798).',
  headline: 'Unweighted mean DirectGen accuracy (%) across Belief Prediction Choice Accuracy (Table 2) and Trade Prediction Direction Accuracy (Table 3).',
  parts: {
    beliefDirect: { name: 'Belief Prediction (DirectGen)', group: 'Task', note: 'Choice accuracy under DirectGen from observed traces (Table 2)' },
    tradeDirect: { name: 'Trade Prediction (DirectGen)', group: 'Task', note: 'Direction accuracy under DirectGen from observed traces (Table 3)' },
  },
  stats: {
    beliefProfile: { name: 'Belief (ProfileGen)', unit: '%', better: 'higher', note: 'Belief choice accuracy with generated user profile (Table 2)' },
    beliefRetrieval: { name: 'Belief (RetrievalGen)', unit: '%', better: 'higher', note: 'Belief choice accuracy with retrieval augmentation (Table 2)' },
    beliefMae: { name: 'Belief Confidence MAE', unit: 'score', better: 'lower', note: 'DirectGen confidence mean absolute error (Table 2)' },
    tradeProfile: { name: 'Trade (ProfileGen)', unit: '%', better: 'higher', note: 'Trade direction accuracy with generated user profile (Table 3)' },
    tradeRetrieval: { name: 'Trade (RetrievalGen)', unit: '%', better: 'higher', note: 'Trade direction accuracy with retrieval augmentation (Table 3)' },
    tradeMedianAe: { name: 'Trade Median AE', unit: 'score', better: 'lower', note: 'DirectGen trade size median absolute error (Table 3)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t2 = tables.find((t) => /Table\s*2\b/i.test(t.caption) && /Belief prediction/i.test(t.caption));
    const t3 = tables.find((t) => /Table\s*3\b/i.test(t.caption) && /Trade prediction/i.test(t.caption));
    if (!t2 || !t3) throw new Error('behaviorbench: Table 2 or Table 3 not found');

    const tradeMap = new Map<string, { dir: number; prof?: number; ret?: number; mae?: number }>();
    for (const r of t3.rows.slice(2)) {
      const m = r[0]?.trim() ?? '';
      if (!m || isRefRow(m) || /No Personalization|models$/i.test(m)) continue;
      const dir = firstNum(r[1]);
      if (dir === undefined) continue;
      tradeMap.set(m, { dir: round(dir), prof: firstNum(r[2]), ret: firstNum(r[3]), mae: firstNum(r[4]) });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw) || /No Personalization|models$/i.test(raw)) continue;
      const bDir = firstNum(r[1]);
      const tr = tradeMap.get(raw);
      if (bDir === undefined || !tr) continue;

      const bProf = firstNum(r[2]);
      const bRet = firstNum(r[3]);
      const bMae = firstNum(r[4]);
      const metrics: Record<string, number> = {
        beliefDirect: round(bDir),
        tradeDirect: tr.dir,
      };
      if (bProf !== undefined) metrics.beliefProfile = round(bProf);
      if (bRet !== undefined) metrics.beliefRetrieval = round(bRet);
      if (bMae !== undefined) metrics.beliefMae = round(bMae, 4);
      if (tr.prof !== undefined) metrics.tradeProfile = round(tr.prof);
      if (tr.ret !== undefined) metrics.tradeRetrieval = round(tr.ret);
      if (tr.mae !== undefined) metrics.tradeMedianAe = round(tr.mae, 2);

      const mapped = MODEL_ALIAS[raw] ?? guardSnapshot(raw);
      rows.push({
        model: mapped,
        score: round((bDir + tr.dir) / 2),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
