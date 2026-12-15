// Qwen Internal ASR Transcription evaluates automatic speech recognition across seven challenging internal sets covering accented English, elders and kids, extreme noise, tongue twisters, Mandarin, Cantonese, and Chinese dialects.
// Table 4 of the benchmark-introducing Qwen3-ASR Technical Report publishes WER/CER (%) (lower is better) across all seven internal conditions for seven ASR models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2601.21337';

const cleanModel = (raw: string): string => {
  const s = raw.replace(/\s+-\s*/g, '-').replace(/\s+/g, ' ').trim();
  if (/^Gemini-2\.5-Pro$/i.test(s)) return 'Gemini 2.5 Pro (snapshot unspecified)';
  if (/^Whisper-large-v3$/i.test(s)) return 'Whisper large-v3';
  return s;
};

const SPLIT_KEYS: [string, string][] = [
  ['Dialog-Accented English', 'accented_en'],
  ['Elders&Kids', 'elders_kids'],
  ['ExtremeNoise', 'extreme_noise'],
  ['TongueTwister', 'tongue_twister'],
  ['Dialog-Mandarin', 'mandarin'],
  ['Dialog-Cantonese', 'cantonese'],
  ['Dialog-Chinese Dialects', 'chinese_dialects'],
];

const board: Leaderboard = {
  benchmark: 'asr-internal-transcription-qwen',
  static: 'paper',
  url: 'https://arxiv.org/abs/2601.21337',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2601.21337 with robots.txt allowing HTML access.',
  headline: 'Mean WER/CER (%, lower is better) across all 7 Qwen internal ASR test sets (Table 4)',
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatInlinePaperTables(html);
    const t = tables.find(
      tbl => tbl.some(r => r[1] === 'Dialog-Accented English') && tbl.some(r => r[1] === 'Dialog-Chinese Dialects'),
    );
    if (!t) throw new Error('Qwen3-ASR internal transcription Table 4 not found');

    const header = t[0];
    const dataRows = new Map<string, string[]>();
    for (const r of t.slice(1)) {
      const split = (r[1] ?? '').trim();
      if (SPLIT_KEYS.some(([name]) => name === split)) dataRows.set(split, r);
    }
    if (dataRows.size !== SPLIT_KEYS.length) {
      throw new Error(`Expected ${SPLIT_KEYS.length} internal ASR splits, got ${dataRows.size}`);
    }

    const rows: LeaderboardRow[] = [];
    for (let c = 2; c < header.length; c++) {
      const rawModel = (header[c] ?? '').trim();
      if (!rawModel) continue;
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (const [splitName, key] of SPLIT_KEYS) {
        const v = num(dataRows.get(splitName)![c]);
        if (v === undefined) throw new Error(`Missing ${splitName} error rate for ${rawModel}`);
        vals.push(v);
        metrics[key] = v;
      }
      const mean = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
      rows.push({ model: cleanModel(rawModel), score: mean, metrics });
    }
    return checked(rows);
  },
};

export default board;
