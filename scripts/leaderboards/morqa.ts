import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.12405';

const LLM_JUDGES: Record<string, string> = {
  deepseekv3: 'DeepSeek-V3-0324',
  'gemini-1.5-pro': 'gemini-1.5-pro-002',
  'gpt-4o': guardSnapshot('GPT-4o'),
  promethesus7bv2: 'Prometheus-7B-v2.0',
};

export default {
  benchmark: 'morqa',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MORQA (arXiv:${ARXIV}, Tables 4, 5, and 9), licensed under CC BY 4.0.`,
  parts: {
    dermaEn: { name: 'DermaVQA (EN)', group: 'English Overall', unit: 'score', better: 'higher' },
    liveqaEn: { name: 'LiveQA (EN)', group: 'English Overall', unit: 'score', better: 'higher' },
    woundcareEn: { name: 'WoundcareVQA (EN)', group: 'English Overall', unit: 'score', better: 'higher' },
    dermaZh: { name: 'DermaVQA (ZH)', group: 'Chinese Factual Consistency', unit: 'score', better: 'higher' },
    meddialogZh: { name: 'MedDialog (ZH)', group: 'Chinese Factual Consistency', unit: 'score', better: 'higher' },
    woundcareZh: { name: 'WoundcareVQA (ZH)', group: 'Chinese Factual Consistency', unit: 'score', better: 'higher' },
  },
  stats: {
    meanAcc: { name: 'Mean Pairwise Judgment Accuracy', unit: '%', better: 'higher' },
  },
  headline:
    'Mean human correlation (avg-corr: mean of Kendall tau, Pearson r, and Spearman rho, higher is better) of LLM-as-judge evaluators across six English and Chinese medical QA tracks from Tables 4 and 5 of MORQA (arXiv:2509.12405), excluding non-LLM n-gram and embedding baselines (ROUGE, BLEU, BERTScore, BLEURT). Table 9 specifies DeepSeek-V3-0324, gemini-1.5-pro-002, and prometheus-7b-v2.0, while undated Azure gpt-4o is guarded.',
  aliases: {
    'DeepSeek-V3-0324': 'deepseek-v3-mar-2025',
    'gemini-1.5-pro-002': 'gemini-1-5-pro-sept-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const tEn = tables.find(
      (tbl) => /Table 4\b/i.test(tbl.caption) && /Human Overall Metric - English/i.test(tbl.caption),
    );
    const tZh = tables.find(
      (tbl) => /Table 5\b/i.test(tbl.caption) && /Factual Consistency Metric - Chinese/i.test(tbl.caption),
    );
    if (!tEn || !tZh) throw new Error('morqa: Table 4 or Table 5 not found');

    const enMap = new Map<string, { d: number; l: number; w: number; accs: number[] }>();
    for (const r of tEn.rows.slice(2)) {
      if (r.length < 16) continue;
      const key = cleanLtxCell(r[0]).toLowerCase();
      if (!(key in LLM_JUDGES)) continue;
      const d = firstNum(r[4]);
      const dAcc = firstNum(r[5]);
      const l = firstNum(r[9]);
      const lAcc = firstNum(r[10]);
      const w = firstNum(r[14]);
      const wAcc = firstNum(r[15]);
      if (d === undefined || l === undefined || w === undefined || dAcc === undefined || lAcc === undefined || wAcc === undefined) continue;
      enMap.set(key, { d, l, w, accs: [dAcc, lAcc, wAcc] });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tZh.rows.slice(2)) {
      if (r.length < 16) continue;
      const key = cleanLtxCell(r[0]).toLowerCase();
      const en = enMap.get(key);
      if (!en) continue;
      const d = firstNum(r[4]);
      const dAcc = firstNum(r[5]);
      const m = firstNum(r[9]);
      const mAcc = firstNum(r[10]);
      const w = firstNum(r[14]);
      const wAcc = firstNum(r[15]);
      if (d === undefined || m === undefined || w === undefined || dAcc === undefined || mAcc === undefined || wAcc === undefined) continue;
      const meanCorr = round((en.d + en.l + en.w + d + m + w) / 6, 4);
      const meanAcc = round(((en.accs[0] + en.accs[1] + en.accs[2] + dAcc + mAcc + wAcc) / 6) * 100, 1);
      rows.push({
        model: LLM_JUDGES[key],
        score: meanCorr,
        metrics: {
          dermaEn: en.d,
          liveqaEn: en.l,
          woundcareEn: en.w,
          dermaZh: d,
          meddialogZh: m,
          woundcareZh: w,
          meanAcc,
        },
      });
    }
    if (rows.length !== 4) throw new Error(`morqa: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
