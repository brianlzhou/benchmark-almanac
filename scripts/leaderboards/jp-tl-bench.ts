import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseAllHtmlTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.00223';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

interface DirScores {
  easy: number;
  hard: number;
  overall: number;
  winRate: number;
}

function parseDirTable(rows: string[][]): Map<string, DirScores> {
  const out = new Map<string, DirScores>();
  for (const r of rows) {
    if (r.length < 5) continue;
    const model = (r[0] ?? '').trim();
    if (!model || /^Model$/i.test(model)) continue;
    const easy = firstNum(r[1]);
    const hard = firstNum(r[2]);
    const overall = firstNum(r[3]);
    const winRate = firstNum(r[4]);
    if (easy === undefined || hard === undefined || overall === undefined || winRate === undefined) {
      continue;
    }
    out.set(model, { easy, hard, overall, winRate });
  }
  return out;
}

const ALIASES: Record<string, string> = {
  'google/gemini-3-flash-preview': 'gemini-3-flash',
  'google/gemini-3-pro-preview': 'gemini-3-pro',
  'deepseek-ai/DeepSeek-V3.1-Terminus': 'deepseek-v3-1-terminus',
  'openai/gpt-oss-120b': 'gpt-oss-120b',
  'openai/gpt-oss-20b': 'gpt-oss-20b',
  'moonshotai/Kimi-K2-Instruct-0905': 'kimi-k2-sep-2025',
  'Qwen/Qwen3-235B-A22B-Instruct-2507': 'qwen3-235b-a22b-instruct-jul-2025',
  'Qwen/Qwen3-30B-A3B-Instruct-2507': 'qwen3-30b-a3b-instruct-jul-2025',
  'Qwen/Qwen3-8B': 'qwen3-8b',
  'Qwen/Qwen3-4B': 'qwen3-4b',
  'google/gemma-3-27b-it': 'gemma-3-27b',
  'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
  'mistralai/Ministral-3-14B-Instruct-2512': 'ministral-3-14b',
  'mistralai/Ministral-3-3B-Instruct-2512': 'ministral-3-3b-instruct',
  'nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B-BF16': 'nemotron-3-nano-30b-a3b',
  'meta-llama/Llama-3.1-405B-Instruct': 'llama-3-1-405b',
  'meta-llama/Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
  'meta-llama/Llama-3.1-8B-Instruct': 'llama-3-1-8b',
  'meta-llama/Llama-3.2-1B-Instruct': 'llama-3-2-1b',
  'meta-llama/Llama-3.2-3B-Instruct': 'llama-3-2-3b',
  'inclusionAI/Ling-flash-2.0': 'ling-flash-2-0',
  'LiquidAI/LFM2-8B-A1B': 'lfm2-8b-a1b',
  'LiquidAI/LFM2-1.2B': 'lfm2-1-2b',
  'microsoft/phi-4': 'phi-4',
  'microsoft/Phi-4-mini-instruct': 'phi-4-mini',
  'microsoft/Phi-4-multimodal-instruct': 'phi-4-multimodal',
  'mistralai/Mistral-7B-Instruct-v0.1': 'mistral-7b-instruct-v0-1',
};

export default {
  benchmark: 'jp-tl-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from JP-TL-Bench v1.0 (arXiv:2601.00223, Appendix F full model scores), under the arXiv.org perpetual non-exclusive license.',
  parts: {
    en_ja_lt: { name: 'EN to JA LT', group: 'EN to JA', unit: 'score', better: 'higher' },
    en_ja_easy_lt: { name: 'EN to JA Easy LT', group: 'EN to JA', unit: 'score', better: 'higher' },
    en_ja_hard_lt: { name: 'EN to JA Hard LT', group: 'EN to JA', unit: 'score', better: 'higher' },
    ja_en_lt: { name: 'JA to EN LT', group: 'JA to EN', unit: 'score', better: 'higher' },
    ja_en_easy_lt: { name: 'JA to EN Easy LT', group: 'JA to EN', unit: 'score', better: 'higher' },
    ja_en_hard_lt: { name: 'JA to EN Hard LT', group: 'JA to EN', unit: 'score', better: 'higher' },
  },
  stats: {
    en_ja_win_rate: { name: 'EN to JA Win Rate', unit: '%', better: 'higher' },
    ja_en_win_rate: { name: 'JA to EN Win Rate', unit: '%', better: 'higher' },
  },
  headline:
    'Mean bidirectional Bradley-Terry LT translation score (0 to 10) averaging EN to JA and JA to EN Overall LT across 64 models on JP-TL-Bench v1.0 from Appendix F of arXiv:2601.00223. Higher is better. Undated Gemini 2.5 API aliases, FP8 checkpoints, community re-uploads, and base checkpoints remain unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseAllHtmlTables(html).filter(
      (t) =>
        t.rows.length >= 60 &&
        t.rows[0]?.length >= 5 &&
        /^Model$/i.test(t.rows[0][0] ?? '') &&
        /Easy\s+LT/i.test(t.rows[0][1] ?? '') &&
        /Overall\s+LT/i.test(t.rows[0][3] ?? ''),
    );
    if (tables.length < 2) {
      throw new Error(`jp-tl-bench: expected 2 Appendix F tables, got ${tables.length}`);
    }

    const enJaMap = parseDirTable(tables[0].rows);
    const jaEnMap = parseDirTable(tables[1].rows);

    const rows: LeaderboardRow[] = [];
    for (const [rawModel, enJa] of enJaMap.entries()) {
      const jaEn = jaEnMap.get(rawModel);
      if (!jaEn) continue;

      let model = guardSnapshot(rawModel);
      if (rawModel === 'unsloth/phi-4') {
        model = 'unsloth/phi-4 (community re-upload)';
      } else if (rawModel === 'meta-llama/Llama-4-Scout-17B-16E') {
        model = 'meta-llama/Llama-4-Scout-17B-16E (base checkpoint)';
      }

      rows.push({
        model,
        score: round((enJa.overall + jaEn.overall) / 2, 2),
        metrics: {
          en_ja_lt: enJa.overall,
          en_ja_easy_lt: enJa.easy,
          en_ja_hard_lt: enJa.hard,
          ja_en_lt: jaEn.overall,
          ja_en_easy_lt: jaEn.easy,
          ja_en_hard_lt: jaEn.hard,
          en_ja_win_rate: enJa.winRate,
          ja_en_win_rate: jaEn.winRate,
        },
      });
    }

    if (rows.length !== 64) {
      throw new Error(`jp-tl-bench: expected 64 paired models from Appendix F, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
