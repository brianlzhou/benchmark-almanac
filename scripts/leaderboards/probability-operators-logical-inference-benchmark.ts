import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2607.27405';

const MODEL_MAP: Record<string, string> = {
  'gemma4:31b': 'Gemma 4 31B',
  'gemma4:12b': 'Gemma 4 12B',
  'gemma4:e4b': 'Gemma 4 E4B',
  'gemma4:e2b': 'Gemma 4 E2B',
  'gemma3:27b': 'Gemma 3 27B',
  'gemma3:12b': 'Gemma 3 12B',
  'gemma3:4b': 'Gemma 3 4B',
  'gemma3:1b': 'Gemma 3 1B',
  'gemma3:270m': 'Gemma 3 270M',
  'qwen3:32b': 'Qwen3-32B',
  'qwen3:14b': 'Qwen3-14B',
  'qwen3:8b': 'Qwen3-8B',
  'qwen3:4b': 'Qwen3-4B',
  'qwen3:1.7b': 'Qwen3-1.7B',
  'qwen3:0.6b': 'Qwen3-0.6B',
  'gpt-oss:20': 'gpt-oss-20b',
  'gpt-oss:120b': 'gpt-oss-120b',
  'Sonnet 4.6': 'Claude Sonnet 4.6',
  'Opus 4.7': 'Claude Opus 4.7',
  'llama3.1:8b': 'Llama-3.1-8B-Instruct',
  'llama3.2:3b': 'Llama-3.2-3B-Instruct',
  'aya-expanse:32b': 'Aya Expanse 32B',
  'aya-expanse:8b': 'Aya Expanse 8B',
  'granite3.2:8b': 'Granite-3.2-8B-Instruct',
  'deepseek-r1:32b': 'DeepSeek-R1-Distill-Qwen-32B',
  'deepseek-r1:14b': 'DeepSeek-R1-Distill-Qwen-14B',
  'deepseek-r1:7b': 'DeepSeek-R1-Distill-Qwen-7B',
  'mistral:7b': 'Mistral-7B (Ollama unspecified)',
};

const leaderboard: Leaderboard = {
  benchmark: 'probability-operators-logical-inference-benchmark',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Competence floor (%) across affirmative and negated valid/invalid probability-operator inference cells (Table 3)',
  terms: `Scores parsed from Table 3 of the Probability Operators Logical Inference Benchmark paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    validAff: { name: 'Valid Aff.', note: 'Valid affirmative cell accuracy (%)' },
    validNeg: { name: 'Valid Neg.', note: 'Valid negated cell accuracy (%)' },
    invalidAff: { name: 'Invalid Aff.', note: 'Invalid affirmative cell accuracy (%)' },
    invalidNeg: { name: 'Invalid Neg.', note: 'Invalid negated cell accuracy (%)' },
  },
  stats: {
    accuracy: { name: 'Overall Acc', note: 'Micro-averaged accuracy across all 14,320 English items (%)', unit: '%', better: 'higher' },
    uncertainRate: { name: 'Uncertain', note: 'Share of responses answered as uncertain (%)', unit: '%', better: 'lower' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+3\b/i.test(tbl.caption) && tbl.rows.some((r) => /\bFloor\b/.test(r.join(' '))));
    if (!t) throw new Error('probability-operators-logical-inference-benchmark: Table 3 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 10) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^(model|mean)$/i.test(raw)) continue;
      const floor = firstNum(r[9] ?? '');
      if (floor === undefined) continue;

      const metrics: Record<string, number> = {};
      const acc = firstNum(r[1] ?? '');
      const unc = firstNum(r[2] ?? '');
      const vAff = firstNum(r[3] ?? '');
      const vNeg = firstNum(r[4] ?? '');
      const iAff = firstNum(r[5] ?? '');
      const iNeg = firstNum(r[6] ?? '');
      if (vAff !== undefined) metrics.validAff = round2(vAff * 100);
      if (vNeg !== undefined) metrics.validNeg = round2(vNeg * 100);
      if (iAff !== undefined) metrics.invalidAff = round2(iAff * 100);
      if (iNeg !== undefined) metrics.invalidNeg = round2(iNeg * 100);
      if (acc !== undefined) metrics.accuracy = round2(acc * 100);
      if (unc !== undefined) metrics.uncertainRate = round2(unc);

      out.push({
        model: MODEL_MAP[raw] ?? raw,
        score: round2(floor * 100),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
