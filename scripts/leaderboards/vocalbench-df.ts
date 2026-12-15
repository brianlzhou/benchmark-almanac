import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.15406';

const MODEL_MAP: Record<string, string> = {
  'Qwen2-Audio-7B': 'Qwen2-Audio-7B-Instruct',
  'Audio-Flamigo-3': 'Audio Flamingo 3',
  'Kimi-Audio': 'Kimi-Audio-7B-Instruct',
  'GLM-4-Voice': 'GLM-4-Voice-9B',
  'Qwen3-Omni-Instruct': 'Qwen3-Omni-30B-A3B-Instruct',
  'Qwen3-Omni-Thinking': 'Qwen3-Omni-30B-A3B-Thinking',
  'Qwen3-Omni-Captioner': 'Qwen3-Omni-30B-A3B-Captioner',
};

const DISFLUENCY_KEYS = [
  'repetition',
  'fillerWord',
  'speechPause',
  'correct',
  'reback',
  'restart',
  'whiteNoise',
  'bgm',
  'multiTalker',
] as const;

export default {
  benchmark: 'vocalbench-df',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VocalBench-DF (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 4.`,
  headline:
    'Average relative accuracy retention (%, scaled from 0 to 1 relative to clean speech accuracy) across all nine speech disfluency and interference types in Table 4, with per-disfluency retention in parts and clean Normal accuracy in stats.',
  aliases: {
    'Qwen3-Omni-30B-A3B-Instruct': 'qwen3-omni-30b-a3b',
    'Qwen3-Omni-30B-A3B-Thinking': 'qwen3-omni-30b-a3b-thinking',
  },
  parts: {
    repetition: { name: 'Repetition', group: 'Disfluency' },
    fillerWord: { name: 'Filler Word', group: 'Disfluency' },
    speechPause: { name: 'Speech Pause', group: 'Disfluency' },
    correct: { name: 'Correction', group: 'Utterance Modification' },
    reback: { name: 'Reback', group: 'Utterance Modification' },
    restart: { name: 'Restart', group: 'Utterance Modification' },
    whiteNoise: { name: 'White Noise', group: 'Acoustic Interference' },
    bgm: { name: 'Background Music (BGM)', group: 'Acoustic Interference' },
    multiTalker: { name: 'Multi-talker', group: 'Acoustic Interference' },
  },
  stats: {
    normalAcc: { name: 'Normal Speech Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table\s*4\b/i.test(x.caption) && /various disfluencies/i.test(x.caption),
    );
    if (!t) throw new Error('vocalbench-df: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(Human|ASR\s*\+|LLM\s+Scale|3B\s*<|Speech-LLM)/i.test(raw)) continue;

      const normal = firstNum(r[1]);
      const avg = firstNum(r[11]);
      if (normal === undefined || avg === undefined) continue;

      const metrics: Record<string, number> = { normalAcc: normal };
      for (let i = 0; i < DISFLUENCY_KEYS.length; i++) {
        const v = firstNum(r[i + 2]);
        if (v !== undefined) metrics[DISFLUENCY_KEYS[i]] = round(v * 100, 1);
      }

      // Section 5 notes Whisper+GPT-4o uses Whisper-large-v3 ASR + GPT-4o (snapshot unspecified).
      if (raw === 'Whisper+GPT-4o') {
        rows.push({
          model: 'Whisper-large-v3 + GPT-4o',
          models: ['Whisper Large v3', guardSnapshot('GPT-4o')],
          score: round(avg * 100, 1),
          metrics,
        });
      } else {
        rows.push({
          model: MODEL_MAP[raw] ?? raw,
          score: round(avg * 100, 1),
          metrics,
        });
      }
    }

    if (rows.length < 22) throw new Error(`vocalbench-df: expected >=22 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
