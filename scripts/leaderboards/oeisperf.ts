// OEISPerf evaluates algorithmic Python optimization on 265 test instances from OEIS sequences.
// Table 2 reports Reference Attainment Rate (%), Reference-Normalized Speedup Score, and No Valid Gain Rate (%)
// across 15 models (with thinking mode enabled and disabled where supported); Table 5 specifies exact versions.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.152.pdf';

const THINKING_TOGGLE_MODELS = new Set([
  'GLM-4.7',
  'Qwen3-14B',
  'DeepSeek-V3.2',
  'Gemini 3 Flash',
  'GPT-5.2',
  'Doubao-Seed-1.8',
  'Gemini 2.5 Flash (snapshot unspecified)',
]);

function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  const hasThinking = /\(thinking\)$/i.test(s);
  const base = s.replace(/\s*\(thinking\)$/i, '').trim();
  let model = base;
  if (/^GLM\s+4\.7$/i.test(base)) model = 'GLM-4.7';
  else if (/^Kimi-K2$/i.test(base)) model = 'Kimi-K2-Thinking';
  else if (/^GPT-OSS-20B$/i.test(base)) model = 'gpt-oss-20b';
  else if (/^Gemini-3-Flash$/i.test(base)) model = 'Gemini 3 Flash';
  else if (/^Gemini-2\.5-Flash$/i.test(base)) model = guardSnapshot('Gemini 2.5 Flash');
  else if (/^Seed-1\.8$/i.test(base)) model = 'Doubao-Seed-1.8';
  else if (/^Claude-Sonnet-4\.5$/i.test(base)) model = 'Claude Sonnet 4.5';
  else if (/^Claude-Haiku-4\.5$/i.test(base)) model = 'Claude Haiku 4.5';
  else model = guardSnapshot(base);

  if (model === 'Kimi-K2-Thinking') return { model };
  if (hasThinking) return { model, setting: 'Thinking' };
  if (THINKING_TOGGLE_MODELS.has(model)) return { model, setting: 'No thinking' };
  return { model };
}

const board: Leaderboard = {
  benchmark: 'oeisperf',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.152/',
  feed: FEED,
  terms: 'Tables 2 and 5 from the OEISPerf Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  stats: {
    rns: {
      name: 'Reference-normalized speedup score',
      unit: 'score',
      better: 'higher',
      note: 'Clipped speedup relative to the slow input and fast reference on a 0 to 100 scale.',
    },
    noValidGainRate: {
      name: 'No valid gain rate',
      unit: '%',
      better: 'lower',
      note: 'Share of test instances where the generated program fails validation or is slower than the initial input.',
    },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Model\s+Params\s+Reference attainment rate \(%\)/,
      /Table 2:\s*Performance comparison of different models\./,
      6000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line
        .trimEnd()
        .match(/^\s*(.{3,40}?)\s{2,}(?:—|\d+(?:\.\d+)?[TB](?:\s*\(\d+(?:\.\d+)?B\))?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const { model, setting } = mapModel(m[1]);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: Number(m[2]),
        metrics: {
          rns: Number(m[3]),
          noValidGainRate: Number(m[4]),
        },
      });
    }
    if (rows.length < 18) throw new Error(`oeisperf: expected >= 18 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
