import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.26542';

function mapVoiceModel(raw: string): { model: string; setting?: string; models?: string[] } {
  const s = cleanLtxCell(raw);
  if (s === 'GPT-realtime') return { model: 'gpt-realtime' };
  if (s === 'Gemini-2.5-Flash-audio') return { model: 'Gemini-2.5-Flash-audio' };
  if (s === 'Nova-Sonic') return { model: 'Amazon Nova Sonic' };
  if (s === 'Qwen2-Audio') return { model: 'Qwen2-Audio-7B-Instruct' };
  if (s === 'UltraVox') return { model: 'UltraVox (version unspecified)' };
  if (s === 'Audio Flamingo 3') return { model: 'Audio Flamingo 3' };
  if (s === 'Audio Flamingo 3 (thinking)') return { model: 'Audio Flamingo 3', setting: 'thinking' };
  if (s === 'Phi-4-multimodal') return { model: 'Phi-4-multimodal' };
  if (s === 'Moshi') return { model: 'Moshi' };
  if (s === 'Freeze-Omni') return { model: 'Freeze-Omni' };
  if (s === 'Qwen2.5-Omni') return { model: 'Qwen2.5-Omni (size unspecified)' };
  if (s === 'LiveAnswer') {
    return {
      model: 'LiveAnswer',
      models: ['GPT-5', 'Llama-3.3-70B-Instruct'],
    };
  }
  return { model: s };
}

export default {
  benchmark: 'vera-voice',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VERA (arXiv:${ARXIV}, Table 3), distributed under the arXiv.org perpetual non-exclusive license.`,
  parts: {
    math: { name: 'Math', unit: '%', better: 'higher' },
    web: { name: 'Web', unit: '%', better: 'higher' },
    science: { name: 'Science', unit: '%', better: 'higher' },
    context: { name: 'Context', unit: '%', better: 'higher' },
    factual: { name: 'Factual', unit: '%', better: 'higher' },
  },
  stats: {
    ttfr: { name: 'Time to First Response', unit: 'seconds', better: 'lower' },
    wer: { name: 'Word Error Rate', unit: '%', better: 'lower' },
  },
  headline:
    'Macro-averaged accuracy (%) across the five VERA voice tracks (Math, Web, Science, Context, and Factual) from Table 3 of arXiv:2509.26542, with per-track accuracies in parts and TTFR and WER in stats. Higher is better. Text-only upper-bound controls are excluded, and LiveAnswer is recorded as a two-model cascade of GPT-5 and Llama-3.3-70B-Instruct per Appendix D.5.',
  aliases: {
    'gpt-realtime': 'gpt-realtime',
    'Qwen2-Audio-7B-Instruct': 'qwen2-audio-7b-instruct',
    'Audio Flamingo 3': 'audio-flamingo-3',
    'Phi-4-multimodal': 'phi-4-multimodal',
    Moshi: 'moshi',
    'GPT-5': 'gpt-5',
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 3:/i.test(tbl.caption) && tbl.rows.some((r) => /TTFR/i.test(r.join(' '))),
    );
    if (!t) throw new Error('vera-voice: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let inTextOnly = false;
    for (const r of t.rows.slice(1)) {
      const label = cleanLtxCell(r[0] ?? '');
      if (!label) continue;
      if (/^Text-Only Upper Bounds/i.test(label)) {
        inTextOnly = true;
        continue;
      }
      if (inTextOnly) continue;
      if (/^(Commercial APIs|Open Voice Models|End-to-End Voice Models|Cascade Baseline)$/i.test(label)) {
        continue;
      }
      const math = firstNum(r[1]);
      const web = firstNum(r[2]);
      const science = firstNum(r[3]);
      const context = firstNum(r[4]);
      const factual = firstNum(r[5]);
      const avg = firstNum(r[6]);
      if (
        math === undefined ||
        web === undefined ||
        science === undefined ||
        context === undefined ||
        factual === undefined ||
        avg === undefined
      ) {
        continue;
      }
      const metrics: Record<string, number> = { math, web, science, context, factual };
      const ttfr = firstNum(r[7]);
      if (ttfr !== undefined) metrics.ttfr = ttfr;
      const wer = firstNum(r[8]);
      if (wer !== undefined) metrics.wer = wer;

      const mapped = mapVoiceModel(label);
      const row: LeaderboardRow = {
        model: mapped.model,
        score: avg,
        metrics,
      };
      if (mapped.setting) row.setting = mapped.setting;
      if (mapped.models) row.models = mapped.models;
      rows.push(row);
    }
    if (rows.length !== 12) throw new Error(`vera-voice: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
