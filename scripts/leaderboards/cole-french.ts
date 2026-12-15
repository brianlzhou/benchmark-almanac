import { cleanCell, guardSnapshot, pdfText, round } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://arxiv.org/pdf/2510.05046';
const PAPER_URL = 'https://arxiv.org/abs/2510.05046';

export default {
  benchmark: 'cole-french',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from COLE (arXiv:2510.05046, Table 4).',
  headline:
    'Overall average score (%) across all 23 French language understanding and generation tasks for 94 evaluated LLMs in Table 4 of the COLE paper (arXiv:2510.05046), excluding RandomBaselineModel. Higher is better. Base checkpoints paired with -it siblings are kept separate as -Base, and undated Gemini 2.5 Pro/Flash, DeepSeek-chat/reasoner, Mistral-large-latest, and Qwen-max are guarded.',
  aliases: {
    'Aya-expanse-8b': 'aya-expanse-8b',
    'Claude-opus-4-20250514': 'claude-opus-4',
    'Claude-sonnet-4-20250514': 'claude-sonnet-4',
    'DeepSeek-R1-0528-Qwen3-8B': 'deepseek-r1-0528-qwen3-8b',
    'DeepSeek-R1-Distill-Llama-8B': 'deepseek-r1-distill-llama-8b',
    'DeepSeek-R1-Distill-Qwen-14B': 'deepseek-r1-distill-qwen-14b',
    'DeepSeek-R1-Distill-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
    'DeepSeek-R1-Distill-Qwen-7B': 'deepseek-r1-distill-qwen-7b',
    'GPT-4.1-2025-04-14': 'gpt-4-1',
    'GPT-4.1-mini-2025-04-14': 'gpt-4-1-mini',
    'GPT-4o-2024-08-06': 'gpt-4o-aug-2024',
    'GPT-4o-mini-2024-07-18': 'gpt-4o-mini',
    'GPT-5-2025-08-07': 'gpt-5',
    'GPT-5-mini-2025-08-07': 'gpt-5-mini',
    'GPT-oss-120b': 'gpt-oss-120b',
    'GPT-oss-20b': 'gpt-oss-20b',
    'Gemma-2-27b-it': 'gemma-2-27b',
    'Gemma-2-9b-it': 'gemma-2-9b',
    'Gemma-2-2b-it': 'gemma-2-2b-it',
    'Grok-4-0709': 'grok-4',
    'Llama-3.2-1B-it': 'llama-3-2-1b',
    'Llama-3.2-3B-it': 'llama-3-2-3b',
    'Meta-Llama-3.1-8B-it': 'llama-3-1-8b',
    'Mixtral-8x7B-it-v0.1': 'mixtral-8x7b-instruct-v0-1',
    'Mixtral-8x7B-v0.1': 'mixtral-8x7b',
    'Phi-4': 'phi-4',
    'QwQ-32B': 'qwq-32b',
    'Qwen2.5-0.5B-it': 'qwen2-5-0-5b',
    'Qwen2.5-1.5B-it': 'qwen2-5-1-5b',
    'Qwen2.5-3B-it': 'qwen2-5-3b',
    'Qwen2.5-7B-it': 'qwen2-5-7b',
    'Qwen2.5-14B-it': 'qwen2-5-14b',
    'Qwen2.5-32B-it': 'qwen2-5-32b',
    'Qwen3-14B': 'qwen3-14b',
    'o1-2024-12-17': 'o1',
    'o1-mini-2024-09-12': 'o1-mini',
    'o3-2025-04-16': 'o3',
    'o3-mini-2025-01-31': 'o3-mini',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const endIdx = text.indexOf('Table 4: Performance of all 95');
    if (endIdx < 0) throw new Error('cole-french: Table 4 caption not found');
    const chunk = text.slice(Math.max(0, endIdx - 50000), endIdx);

    const rawEntries: { rawName: string; avg: number }[] = [];
    for (const line of chunk.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9][A-Za-z0-9.\-_ ()ΓΥ]+?)\s{2,}(?:(?:\d+\.\d+)\s+){20,}(\d+\.\d+)\s*$/);
      if (!m) continue;
      const rawName = cleanCell(m[1]).replace(/\s*\([ΓΥ]+\)\s*$/u, '').trim();
      if (!rawName || /^RandomBaselineModel$/i.test(rawName)) continue;
      rawEntries.push({ rawName, avg: round(Number(m[2]), 2) });
    }
    if (rawEntries.length !== 94) throw new Error(`cole-french: expected 94 models, got ${rawEntries.length}`);

    // Detect base models that have an explicit -it sibling in Table 4 so base never collides with instruct.
    const itBases = new Set(
      rawEntries
        .filter((e) => /-it$/i.test(e.rawName))
        .map((e) => e.rawName.replace(/-it$/i, '').toLowerCase()),
    );

    const rows: LeaderboardRow[] = [];
    for (const { rawName, avg } of rawEntries) {
      let model = rawName;
      if (itBases.has(rawName.toLowerCase())) {
        model = `${rawName}-Base`;
      } else if (/^DeepSeek-chat$/i.test(rawName)) {
        model = 'DeepSeek-V3 (snapshot unspecified)';
      } else if (/^DeepSeek-reasoner$/i.test(rawName)) {
        model = 'DeepSeek-R1 (snapshot unspecified)';
      } else if (/^Qwen-max$/i.test(rawName)) {
        model = 'Qwen-Max (snapshot unspecified)';
      } else if (/^Grok-3(?:-mini)?(?:-fast)?-latest$/i.test(rawName)) {
        model = `${rawName} (snapshot unspecified)`;
      } else if (/^Pixtral-large-latest$/i.test(rawName)) {
        model = 'Pixtral-Large (snapshot unspecified)';
      } else {
        model = guardSnapshot(rawName);
      }
      rows.push({ model, score: avg });
    }
    return rows;
  },
} satisfies Leaderboard;
