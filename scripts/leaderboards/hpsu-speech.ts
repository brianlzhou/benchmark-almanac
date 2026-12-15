import {
  cleanLtxCell,
  fetchArxivHtml,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.23178';

function parseCellNums(cell: string): number[] {
  return cleanLtxCell(cell)
    .split('|')
    .map((s) => Number(s.trim()))
    .filter((v) => Number.isFinite(v));
}

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'AF3') return 'Audio Flamingo 3';
  if (s === 'Kimi-Audio') return 'Kimi-Audio-Instruct';
  if (s === 'Qwen-Audio') return 'Qwen-Audio-Chat';
  if (s === 'Qwen2-Audio') return 'Qwen2-Audio-Instruct';
  if (s === 'BC-Omni-1.5') return 'Baichuan-Omni-1.5';
  if (s === 'Qwen-2.5-Omni') return 'Qwen2.5-Omni-7B';
  return guardSnapshot(s);
}

export default {
  benchmark: 'hpsu-speech',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from HPSU (arXiv:${ARXIV}, Table 4), under the arXiv.org perpetual non-exclusive license.`,
  parts: {
    en_avg: { name: 'English Average (16 tasks)', group: 'Languages', unit: '%', better: 'higher' },
    zh_avg: { name: 'Chinese Average (16 tasks)', group: 'Languages', unit: '%', better: 'higher' },
    social: { name: 'Social Attributes', group: 'Dimensions', unit: '%', better: 'higher' },
    emotion_rec: { name: 'Emotion Recognition', group: 'Dimensions', unit: '%', better: 'higher' },
    emotion_reason: { name: 'Emotion Reasoning', group: 'Dimensions', unit: '%', better: 'higher' },
    nonverbal: { name: 'Nonverbal Behavior', group: 'Dimensions', unit: '%', better: 'higher' },
    discourse: { name: 'Discourse Context', group: 'Dimensions', unit: '%', better: 'higher' },
  },
  headline:
    'Bilingual mean accuracy (%) averaged across all 32 subtasks (16 English and 16 Chinese) for all 10 speech-language models evaluated on both languages in Table 4 of the HPSU paper (arXiv:2511.23178), with English/Chinese averages and five paralinguistic dimensions in parts. Higher is better. Human, Random Guess, Whisper+GPT, and English-only rows (AF2, Soundwave, AF3.5) are excluded to keep identical language coverage across all rows, and undated Gemini 2.5 Flash/Pro are guarded.',
  aliases: {
    'Audio Flamingo 3': 'audio-flamingo-3',
    'Kimi-Audio-Instruct': 'kimi-audio-7b-instruct',
    'Qwen2-Audio-Instruct': 'qwen2-audio-7b-instruct',
    SALMONN: 'salmonn',
    'Baichuan-Omni-1.5': 'baichuan-omni-1-5',
    'Qwen2.5-Omni-7B': 'qwen2-5-omni-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) =>
        /Table 4:/i.test(tbl.caption) &&
        tbl.rows.some((r) => /BC-Omni-1\.5/i.test(r.join(' '))),
    );
    if (!t) throw new Error('hpsu-speech: Table 4 not found');

    const byLang = {
      EN: new Map<string, { raw: string; dims: number[]; avg: number }>(),
      ZH: new Map<string, { raw: string; dims: number[]; avg: number }>(),
    };

    for (const r of t.rows.slice(2)) {
      const lang = cleanLtxCell(r[0] ?? '') as 'EN' | 'ZH';
      if (lang !== 'EN' && lang !== 'ZH') continue;
      const raw = cleanLtxCell(r[1] ?? '');
      if (!raw || isRefRow(raw) || /^(?:Whisper\+GPT|Random Guess)$/i.test(raw)) continue;
      const groups = r.slice(2, 7).map(parseCellNums);
      if (groups.length !== 5 || groups.some((g) => g.length < 3)) continue;
      const flat = groups.flat();
      if (flat.length !== 16) continue;
      const dims = groups.map((g) => g.reduce((a, b) => a + b, 0) / g.length);
      const avg = flat.reduce((a, b) => a + b, 0) / flat.length;
      byLang[lang].set(raw, { raw, dims, avg });
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, en] of byLang.EN.entries()) {
      const zh = byLang.ZH.get(raw);
      if (!zh) continue;
      rows.push({
        model: mapModel(raw),
        score: round((en.avg + zh.avg) / 2, 2),
        metrics: {
          en_avg: round(en.avg, 2),
          zh_avg: round(zh.avg, 2),
          social: round((en.dims[0] + zh.dims[0]) / 2, 2),
          emotion_rec: round((en.dims[1] + zh.dims[1]) / 2, 2),
          emotion_reason: round((en.dims[2] + zh.dims[2]) / 2, 2),
          nonverbal: round((en.dims[3] + zh.dims[3]) / 2, 2),
          discourse: round((en.dims[4] + zh.dims[4]) / 2, 2),
        },
      });
    }
    if (rows.length !== 10) throw new Error(`hpsu-speech: expected 10 bilingual rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
