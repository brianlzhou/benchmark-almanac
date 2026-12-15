import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2602.21992';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'InternVL2.5-8B': 'internvl2-5-8b',
  'InternVL2.5-4B': 'internvl2-5-4b',
  'InternVL2.5-26B': 'internvl2-5-26b',
  'DeepSeek-VL2-Tiny': 'deepseek-vl2-tiny',
  'DeepSeek-VL2-Small': 'deepseek-vl2-small',
  'DeepSeek-VL2-Base': 'deepseek-vl2',
  'Llama3.2-11B-Vision': 'llama-3-2-11b',
  'LLaVA-1.5-7B': 'llava-v1-5-7b',
  'LLaVA-v1.6-Mistral-7B': 'llava-v1-6-mistral-7b',
  'LLaVA-v1.6-Vicuna-13B': 'llava-v1-6-vicuna-13b',
  'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
  'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
  'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
};

export default {
  benchmark: 'panoenv',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from PanoEnv (arXiv:2602.21992, Tables 2 and 3), published under the arXiv.org perpetual non-exclusive license.',
  parts: {
    true_false: { name: 'True/False', group: 'Question Type', unit: '%', better: 'higher' },
    multiple_choice: { name: 'Multiple Choice', group: 'Question Type', unit: '%', better: 'higher' },
    open_ended: { name: 'Open-Ended', group: 'Question Type', unit: '%', better: 'higher' },
  },
  stats: {
    accuracyRewardWeight: { name: 'GRPO accuracy reward weight', unit: 'score', note: 'Table 5 training coefficient for accuracy.' },
    formatRewardWeight: { name: 'GRPO format reward weight', unit: 'score', note: 'Table 5 training coefficient for format.' },
    q_score: { name: 'Q-Score', unit: 'score', better: 'higher', note: 'LLM-judged answer quality on a 0 to 10 scale.' },
    p_score: { name: 'P-Score', unit: 'score', better: 'higher', note: 'LLM-judged panoramic perceptual score on a 0 to 10 scale.' },
  },
  headline:
    'Overall accuracy (%) across 14 baseline VLMs and the LoRA GRPO-Balanced checkpoint on PanoEnv-QA from Tables 2 and 3 of arXiv:2602.21992. Higher is better. Variant-unspecified Qwen3-VL-8B and the task-trained GRPO-Balanced checkpoint remain unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find(
      (t) =>
        /Table 2\s*:\s*Overall performance and per-type accuracy breakdown/i.test(t.caption) &&
        t.rows.some((r) => /InternVL2\.5-8B/i.test(r[0] ?? '')),
    );
    const t3 = tables.find(
      (t) =>
        /Table 3\s*:\s*Comprehensive comparison of our GRPO-trained models/i.test(t.caption) &&
        t.rows.some((r) => /GRPO-Balanced/i.test(r[0] ?? '')),
    );
    if (!t2 || !t3) throw new Error('panoenv: Tables 2 or 3 not found');

    if (t3.rows[0]?.[6] !== 'Params') throw new Error('PanoEnv size column missing');
    const params = (label: string, score: number) => {
      const entry = t3.rows.find(r => r[0] === label);
      const value = entry?.[6]?.match(/^(\d+)B$/);
      if (value && entry && Number(entry[1]) === score) return { params: Number(value[1]) };
      return {};
    };
    const training = tables.find(t => /^Table 5\s*: Hyperparameter configurations for GRPO/.test(t.caption));
    const weights = training?.rows.find(r => r[0] === 'Reward Weights (Acc, Fmt)')?.[1].match(/^\((\d+\.\d+),\s*(\d+\.\d+)\)$/);
    if (!weights) throw new Error('Missing GRPO training weights');
    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(Model|Overall Performance)$/i.test(raw) || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 6) continue;
      const [acc, qScore, pScore, tf, mc, oe] = nums;
      rows.push({
        ...params(raw === 'Qwen2.5-VL-7B' ? 'Qwen2.5-VL-7B (Base)' : raw, acc),
        model: ALIASES[raw] ? raw : guardSnapshot(raw),
        score: acc,
        metrics: {
          true_false: tf,
          multiple_choice: mc,
          open_ended: oe,
          q_score: qScore,
          p_score: pScore,
        },
      });
    }

    const grpoRow = t3.rows.find((r) => /GRPO-Balanced/i.test(r[0] ?? ''));
    if (grpoRow) {
      // Model | Total Acc | T/F | MC | OE | T/F+MCQ | Params | Q-Score | P-Score
      const acc = firstNum(grpoRow[1]);
      const tf = firstNum(grpoRow[2]);
      const mc = firstNum(grpoRow[3]);
      const oe = firstNum(grpoRow[4]);
      const qScore = firstNum(grpoRow[7]);
      const pScore = firstNum(grpoRow[8]);
      if (
        acc !== undefined &&
        tf !== undefined &&
        mc !== undefined &&
        oe !== undefined &&
        qScore !== undefined &&
        pScore !== undefined
      ) {
        rows.push({
          ...params(grpoRow[0], acc),
          model: 'Qwen2.5-VL-7B+GRPO-Balanced',
          score: acc,
          metrics: {
            accuracyRewardWeight: Number(weights[1]),
            formatRewardWeight: Number(weights[2]),
            true_false: tf,
            multiple_choice: mc,
            open_ended: oe,
            q_score: qScore,
            p_score: pScore,
          },
        });
      }
    }

    if (rows.length !== 15) {
      throw new Error(`panoenv: expected 15 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
