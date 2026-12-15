import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://arxiv.org/pdf/2601.12346';
const PAPER_URL = 'https://arxiv.org/abs/2601.12346';

export default {
  benchmark: 'mmdeepresearch-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  harnesses: 'system',
  terms: 'Static paper results from MMDeepResearch-Bench (arXiv:2601.12346, Table 1).',
  parts: {
    readability: { name: 'FLAE Readability', group: 'FLAE', unit: '%', better: 'higher' },
    insight: { name: 'FLAE Insight', group: 'FLAE', unit: '%', better: 'higher' },
    structure: { name: 'FLAE Structure', group: 'FLAE', unit: '%', better: 'higher' },
    verification: { name: 'TRACE Verification', group: 'TRACE', unit: '%', better: 'higher' },
    consistency: { name: 'TRACE Consistency', group: 'TRACE', unit: '%', better: 'higher' },
    coverage: { name: 'TRACE Coverage', group: 'TRACE', unit: '%', better: 'higher' },
    fidelity: { name: 'MOSAIC Fidelity', group: 'MOSAIC', unit: '%', better: 'higher' },
    semantics: { name: 'MOSAIC Semantics', group: 'MOSAIC', unit: '%', better: 'higher' },
    accuracy: { name: 'MOSAIC Accuracy', group: 'MOSAIC', unit: '%', better: 'higher' },
    vqa: { name: 'MOSAIC VQA', group: 'MOSAIC', unit: '%', better: 'higher' },
  },
  headline:
    'Overall MMDR-Bench score (0 to 100 scale) across 28 evaluated models and deep-research agent systems in Table 1 of the MMDeepResearch-Bench paper (arXiv:2601.12346), with FLAE, TRACE, and MOSAIC diagnostic dimensions in parts. Higher is better. Undated GPT-4o, Gemini 2.5 Pro/Flash, Qwen3-235B-A22B, and Qwen3-VL-235B-A22B checkpoints are guarded.',
  aliases: {
    'o3-mini': 'o3-mini',
    'DeepSeek-V3.2': 'deepseek-v3-2',
    'Kimi K2 Thinking': 'kimi-k2-thinking',
    'GPT-4.1': 'gpt-4-1',
    'GPT-4.1 mini': 'gpt-4-1-mini',
    'GPT-4.1 nano': 'gpt-4-1-nano',
    'GPT-5 mini': 'gpt-5-mini',
    'GPT-5.1': 'gpt-5-1',
    'GPT-5.2': 'gpt-5-2',
    'GPT-5.4': 'gpt-5-4',
    'Grok-3': 'grok-3',
    'Grok-4 Fast': 'grok-4-fast',
    'Claude 4.5 Haiku': 'claude-haiku-4-5',
    'Claude 4.5 Sonnet': 'claude-sonnet-4-5',
    'Claude 4.5 Opus': 'claude-opus-4-5',
    'Gemini 3 Flash': 'gemini-3-flash',
    'Gemini 3 Pro': 'gemini-3-pro',
    'Gemini 3.1 Flash Lite': 'gemini-3-1-flash-lite',
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 1\s+Results for 28 systems on MMDR-Bench/i,
      /Finding 3:/i,
      5000,
    );
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z][A-Za-z0-9.\- ()/]+?)\s+((?:\d+\.\d+\s+){10}\d+\.\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (/^(?:Model|Single-Modal|Multimodal|Deep Research Agent)/i.test(raw)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 11) continue;
      const [overall, readability, insight, structure, verification, consistency, coverage, fidelity, semantics, accuracy, vqa] =
        nums;

      let model = raw;
      let harness: string | undefined;
      let setting: string | undefined;
      if (/^OpenAI o3-mini$/i.test(raw)) model = 'o3-mini';
      else if (/^Kimi K2 \(Thinking\)$/i.test(raw)) model = 'Kimi K2 Thinking';
      else if (/^Qwen 3 235B \(A22B\)$/i.test(raw)) model = 'Qwen3-235B-A22B (snapshot unspecified)';
      else if (/^Qwen 3 VL 235B \(A22B\)$/i.test(raw)) model = 'Qwen3-VL-235B-A22B (variant unspecified)';
      else if (/^Grok-4 \(Fast Reasoning\)$/i.test(raw)) {
        model = 'Grok-4 Fast';
        setting = 'reasoning';
      } else if (/^ChatGPT Deep Research \(o3-mini\)$/i.test(raw)) {
        model = 'o3-mini';
        harness = 'ChatGPT Deep Research';
      } else if (/^Gemini Deep Research \(Gemini 3 Pro\)$/i.test(raw)) {
        model = 'Gemini 3 Pro';
        harness = 'Gemini Deep Research';
      } else {
        model = guardSnapshot(raw);
      }

      rows.push({
        model,
        ...(harness ? { harness } : {}),
        ...(setting ? { setting } : {}),
        score: overall,
        metrics: {
          readability,
          insight,
          structure,
          verification,
          consistency,
          coverage,
          fidelity,
          semantics,
          accuracy,
          vqa,
        },
      });
    }
    if (rows.length !== 28) throw new Error(`mmdeepresearch-bench: expected 28 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
