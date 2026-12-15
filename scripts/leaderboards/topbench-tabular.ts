import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2604.28076';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'topbench-tabular',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from TopBench (arXiv:2604.28076, Table 2), licensed under CC BY 4.0.',
  parts: {
    single_point: { name: 'Single Point Prediction Acc', group: 'Tasks', unit: '%', better: 'higher' },
    decision_making: { name: 'Decision Making Acc', group: 'Tasks', unit: '%', better: 'higher' },
    treatment_effect: { name: 'Treatment Effect Trend Acc', group: 'Tasks', unit: '%', better: 'higher' },
    ranking_f1: { name: 'Ranking and Filtering Cls F1', group: 'Tasks', unit: '%', better: 'higher' },
  },
  stats: {
    singleLogic: { name: 'Single point logic score', unit: 'score', better: 'higher' },
    decisionAcc: { name: 'Decision making accuracy', unit: '%', better: 'higher' },
    decisionLogic: { name: 'Decision making logic score', unit: 'score', better: 'higher' },
    treatmentAcc: { name: 'Treatment effect accuracy', unit: '%', better: 'higher' },
    treatmentLogic: { name: 'Treatment effect logic score', unit: 'score', better: 'higher' },
    rankingRecall: { name: 'Ranking recall', unit: '%', better: 'higher' },
    infoSingle: { name: 'Single point with semantic information', unit: '%', better: 'higher' },
    infoDecision: { name: 'Decision making with semantic information', unit: '%', better: 'higher' },
    infoTreatment: { name: 'Treatment effect with semantic information', unit: '%', better: 'higher' },
    infoRankingNmae: { name: 'Ranking NMAE with semantic information', unit: 'score', better: 'lower' },
    infoRankingF1: { name: 'Ranking F1 with semantic information', unit: '%', better: 'higher' },
    ranking_ndcg: { name: 'Ranking Regression NDCG', unit: '%', better: 'higher' },
    ranking_nmae: { name: 'Ranking Regression NMAE', unit: 'score', better: 'lower' },
  },
  headline:
    'Mean primary accuracy/F1 (%) across all four TopBench tabular prediction tasks (Single Point Acc, Decision Making Dec, Treatment Effect Trend, Ranking Cls F1) under the Agentic Code-Execution Framework from Table 2 of arXiv:2604.28076, scaled from 0 to 1 proportions to percentages. Higher is better. Size-unspecified Qwen3-Instruct and Qwen3-Thinking rows remain unlinked.',
  aliases: {
    'GPT-5.2': 'gpt-5-2',
    'Claude Sonnet 4.5': 'claude-sonnet-4-5',
    'Gemini 3 Flash': 'gemini-3-flash',
    'DeepSeek-V3.2': 'deepseek-v3-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2\s*:\s*Main Evaluation Results on TopBench/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'Claude Sonnet 4.5'),
    );
    if (!tbl) throw new Error('topbench-tabular: Table 2 not found');

    const comparison = tables.find((t) => /^Table 3\b.*Semantic Information Ablation/.test(t.caption));
    const section = comparison?.rows.findIndex((r) => r[0] === 'Agentic Code-Execution Framework') ?? -1;
    const ablation = section >= 0 ? comparison?.rows.slice(section + 1) : undefined;
    const rows: LeaderboardRow[] = [];
    let inAgentic = false;
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (/Agentic Code-Execution Framework/i.test(raw)) {
        inAgentic = true;
        continue;
      }
      if (!inAgentic) continue;
      if (
        !raw ||
        /^(Model|General LLMs|Reasoning-Enhanced|Tabular Specialists|Regression|Acc\.)/i.test(raw) ||
        isRefRow(raw)
      ) {
        continue;
      }
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 12) continue;
      const [spAcc, singleLogic, decAcc, decisionLogic, decDec, treatAcc, treatmentLogic, treatTrend, recall, rankNdcg, rankNmae, rankF1] = nums;
      const info: Record<string, number> = {};
      // Require the exact unmodified label and all five original values. A bare DeepSeek name is ambiguous.
      const comparisonRow = ablation?.find((row) => row[0] === raw && row.length === 11 &&
        [spAcc, decDec, treatTrend, rankNmae, rankF1].every((v, j) => firstNum(row[1 + j * 2]) === v));
      if (comparisonRow) {
        for (const [c, key] of [[2, 'infoSingle'], [4, 'infoDecision'], [6, 'infoTreatment'], [8, 'infoRankingNmae'], [10, 'infoRankingF1']] as const) {
          const v = comparisonRow[c];
          if (/^\d+(?:\.\d+)?$/.test(v)) info[key] = c === 8 ? Number(v) : round(Number(v) * 100, 2);
        }
      }

      let model = raw;
      let setting: string | undefined;
      if (raw === 'DeepSeek-V3.2-Instruct') {
        model = 'DeepSeek-V3.2';
        setting = 'non-thinking';
      } else if (raw === 'DeepSeek-V3.2-Thinking') {
        model = 'DeepSeek-V3.2';
        setting = 'thinking';
      } else if (/^Qwen3-(Instruct|Thinking)$/i.test(raw)) {
        model = `${raw} (size unspecified)`;
      }

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(((spAcc + decDec + treatTrend + rankF1) / 4) * 100, 1),
        metrics: {
          ...info,
          singleLogic,
          decisionAcc: round(decAcc * 100, 2),
          decisionLogic,
          treatmentAcc: round(treatAcc * 100, 2),
          treatmentLogic,
          rankingRecall: round(recall * 100, 2),
          single_point: round(spAcc * 100, 1),
          decision_making: round(decDec * 100, 1),
          treatment_effect: round(treatTrend * 100, 1),
          ranking_f1: round(rankF1 * 100, 1),
          ranking_ndcg: round(rankNdcg * 100, 1),
          ranking_nmae: rankNmae,
        },
      });
    }
    if (rows.length < 7) throw new Error(`topbench-tabular: expected >=7 agentic rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
