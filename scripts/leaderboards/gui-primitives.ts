import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact identifiers from Table 4 of the paper
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Claude Opus 4.7': { model: 'Claude Opus 4.7' },
  'GPT-5 (reasoning)': { model: 'GPT-5', setting: 'reasoning' },
  'Claude Haiku 4.5': { model: 'Claude Haiku 4.5' },
  'Claude Sonnet 4.6': { model: 'Claude Sonnet 4.6' },
  'Qwen2.5-VL-7B-Instruct': { model: 'Qwen2.5-VL-7B' },
  'Gemma 3-27B-it (HF)': { model: 'Gemma 3 27B' },
  'gemma3:27b (ollama, Q4)': { model: 'Gemma 3 27B', setting: 'ollama-q4' },
  'OS-Atlas-Base-7B': { model: 'OS-Atlas-Base-7B' },
  'GPT-4.1': { model: 'GPT-4.1' },
  'InternVL3-8B': { model: 'InternVL3-8B' },
  'MiniCPM-V (ollama)': { model: 'MiniCPM-V (Ollama Q4)' },
  'Gemma 3-12B-it (HF)': { model: 'Gemma 3 12B' },
  'Gemini 3.1 Flash Lite': { model: 'Gemini 3.1 Flash-Lite' },
  'GPT-4o-mini': { model: 'GPT-4o-mini (snapshot unspecified)' },
  'PaliGemma 2-3B-mix-448': { model: 'PaliGemma-2-3B-mix-448' },
  'Qwen2-VL-7B-Instruct': { model: 'Qwen2-VL-7B-Instruct' },
  'PaliGemma 2-10B-mix-448': { model: 'PaliGemma-2-10B-mix-448' },
  'Gemma 3-4B-it (HF)': { model: 'Gemma 3 4B' },
  'Llama-3.2-11B-Vision': { model: 'Llama 3.2 11B' },
};

const board: Leaderboard = {
  benchmark: 'gui-primitives',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2620/',
  feed: 'https://aclanthology.org/2026.emnlp-main.2620.pdf',
  terms: 'Tables 3 and 4 from the GUI-Primitives paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Strict point-in-box grounding accuracy on the full 994-item GUI-Primitives benchmark, scaled to percentage.',
  parts: {
    core: { name: 'Human-Verified Core (n=196)', group: 'Split' },
    clean: { name: 'Human-Clean Core (n=185)', group: 'Split' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+Full\s+Core\s+Clean/, /B\s+Models,\s*Versions/, 3500);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      // Table 3 sits in the left column of a two-column page (cols 0-54)
      const left = line.slice(0, 55).trimEnd();
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9.:() ,_-]+?)\s{2,}(0\.\d+)\s+(0\.\d+|—)\s+(0\.\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const full = round(Number(m[2]) * 100, 1);
      const core = m[3] === '—' ? undefined : round(Number(m[3]) * 100, 1);
      const clean = round(Number(m[4]) * 100, 1);
      const mapped = MODEL_MAP[raw];
      const metrics: Record<string, number> = { clean };
      if (core !== undefined) metrics.core = core;
      const row: LeaderboardRow = {
        model: mapped ? mapped.model : guardSnapshot(raw),
        score: full,
        metrics,
      };
      if (mapped?.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 19) throw new Error(`GUI-Primitives Table 3 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
