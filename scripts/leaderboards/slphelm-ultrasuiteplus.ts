import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2509.16765';
const pct = (v: number) => Math.round(v * 1000) / 10;

function firstNum(cell: string | undefined): number | undefined {
  if (!cell) return undefined;
  const m = cell.match(/\d+\.\d+/);
  return m ? num(m[0]) : undefined;
}

function cleanModel(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  const map: Record<string, string> = {
    'gemini-2.0-flash-lite': 'Gemini 2.0 Flash-Lite (snapshot unspecified)',
    'gemini-2.0-flash': 'Gemini 2.0 Flash (snapshot unspecified)',
    'gpt-4o-mini-audio': 'GPT-4o-mini Audio (snapshot unspecified)',
    'gpt-4o-audio': 'GPT-4o Audio (snapshot unspecified)',
    'gpt-4o-mini-transcribe': 'GPT-4o-mini Transcribe (snapshot unspecified)',
    'gpt-4o-transcribe': 'GPT-4o Transcribe (snapshot unspecified)',
    'whisper-gpt4o': 'Whisper + GPT-4o (cascade, snapshot unspecified)',
  };
  return map[s.toLowerCase()] ?? s;
}

export default {
  benchmark: 'slphelm-ultrasuiteplus',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 2 of arXiv:2509.16765 (SLP-HELM / UltraSuite+, 2025).',
  headline: 'Zero-shot speech sound disorder diagnosis Micro F1 (%) across all 15 baseline audio models from Table 2 of arXiv:2509.16765, with ASR diagnosis, disorder type, symptom diagnosis Micro F1, Macro F1, and WER in stats.',
  aliases: {
    'Phi-4-multimodal-instruct': 'phi-4-multimodal',
    'qwen2-audio-7b-instruct': 'qwen2-audio-7b-instruct',
    'qwen2.5-omni-7b': 'qwen2-5-omni-7b',
  },
  parts: {
    asrDiag: 'ASR Diagnosis Micro F1',
    disorderType: 'Disorder Type Micro F1',
    symptomDiag: 'Symptom Diagnosis Micro F1',
  },
  stats: {
    disorderMacroF1: { name: 'Disorder Diagnosis Macro F1', unit: '%', better: 'higher' },
    wer: { name: 'Word Error Rate (WER)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 20 && /Micro F1/i.test(g[0]?.[1] ?? '') && /Disorder Diag/i.test(g[1]?.[1] ?? '') && /WER/i.test(g[1]?.[13] ?? ''),
    );
    if (!t) throw new Error('slphelm-ultrasuiteplus: Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const raw = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!raw) continue;
      if (/Finetuned Models|Fewshot Prompting/i.test(raw)) break;
      const microF1 = firstNum(r[1]);
      if (microF1 === undefined) continue;
      const metrics: Record<string, number> = {};
      const asr = firstNum(r[2]); if (asr !== undefined) metrics.asrDiag = pct(asr);
      const dtype = firstNum(r[3]); if (dtype !== undefined) metrics.disorderType = pct(dtype);
      const sym = firstNum(r[4]); if (sym !== undefined) metrics.symptomDiag = pct(sym);
      const macro = firstNum(r[5]); if (macro !== undefined) metrics.disorderMacroF1 = pct(macro);
      const wer = firstNum(r[13]); if (wer !== undefined) metrics.wer = pct(wer);
      rows.push({ model: cleanModel(raw), score: pct(microF1), metrics });
    }
    if (rows.length !== 15) throw new Error(`slphelm-ultrasuiteplus: expected 15 zero-shot rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
