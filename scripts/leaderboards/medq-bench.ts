// MedQ-Bench evaluates medical image quality assessment across five imaging modalities on two
// tasks: multiple-choice Perception (accuracy in percent) and free-form Description (0 to 8 score
// graded by GPT-4o across completeness, preciseness, consistency, and quality). Because the two
// tasks use incompatible units, Perception Overall (%) from Table 1 serves as the headline across
// all 23 evaluated models (skipping random guess, Non-experts, and Human experts), with Perception
// sub-categories in parts and Description scores in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.emnlp-main.1129.pdf';

const rename: Record<string, { model: string; params?: number }> = {
  'Qwen2.5-VL-Instruct (7B)': { model: 'Qwen2.5-VL-7B-Instruct', params: 7 },
  'Qwen2.5-VL-Instruct (32B)': { model: 'Qwen2.5-VL-32B-Instruct', params: 32 },
  'InternVL3 (8B)': { model: 'InternVL3-8B', params: 8 },
  'InternVL3 (38B)': { model: 'InternVL3-38B', params: 38 },
  'Qwen3-VL-235B': { model: 'Qwen3-VL-235B (variant unspecified)', params: 235 },
  'Qwen2.5-VL-Instruct (72B)': { model: 'Qwen2.5-VL-72B-Instruct', params: 72 },
  'Qwen3.5 (397B)': { model: 'Qwen3.5-397B-A17B', params: 397 },
  'BiMediX2 (8B)': { model: 'BiMediX2-8B', params: 8 },
  'Lingshu (32B)': { model: 'Lingshu-32B', params: 32 },
  'MedGemma (27B)': { model: 'MedGemma-27B', params: 27 },
  'Claude-4-Sonnet': { model: 'Claude Sonnet 4' },
};

const board: Leaderboard = {
  benchmark: 'medq-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1129/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.emnlp-main.1129/.',
  headline: 'The paper reports Perception accuracy (%) and Description quality (0 to 8 score) with no combined score, so this is Perception Overall accuracy (%), the first task in Table 1.',
  parts: {
    yesOrNo: { name: 'Yes-or-No', group: 'Perception', unit: '%' },
    what: { name: 'What', group: 'Perception', unit: '%' },
    how: { name: 'How', group: 'Perception', unit: '%' },
  },
  stats: {
    descriptionOverall: { name: 'Description overall (0 to 8)', unit: 'score', better: 'higher' },
    descComp: { name: 'Description completeness (0 to 2)', unit: 'score', better: 'higher' },
    descPrec: { name: 'Description preciseness (0 to 2)', unit: 'score', better: 'higher' },
    descCons: { name: 'Description consistency (0 to 2)', unit: 'score', better: 'higher' },
    descQual: { name: 'Description quality (0 to 2)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const block = pdf.split('Table 1: Performance of different models on the MCQA perception')[0]?.split('\f').at(-1) ?? '';
    if (!block.includes('Perception') || !block.includes('Description')) {
      throw new Error('MedQ-Bench Table 1 missing');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.trim().match(/^(.+?)\s+(\d+\.\d{2})%\s+(\d+\.\d{2})%\s+(\d+\.\d{2})%\s+(\d+\.\d{2})%\s+(\d+\.\d{3})\s+(\d+\.\d{3})\s+(\d+\.\d{3})\s+(\d+\.\d{3})\s+(\d+\.\d{3})$/);
      if (!m) continue;
      const raw = m[1].trim();
      if (/^(?:random|non-experts|human)/i.test(raw)) continue;
      const info = rename[raw] ?? { model: raw };
      const [yesOrNo, what, how, score, descComp, descPrec, descCons, descQual, descriptionOverall] = m.slice(2).map(Number);
      rows.push({
        model: info.model,
        ...(info.params ? { params: info.params } : {}),
        score,
        metrics: { yesOrNo, what, how, descriptionOverall, descComp, descPrec, descCons, descQual },
      });
    }
    return checked(rows, 23);
  },
};

export default board;
