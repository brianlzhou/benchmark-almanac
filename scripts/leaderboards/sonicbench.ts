import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxSpanTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.11039';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

// Exact checkpoints verified verbatim from Table 6 of arXiv:2601.11039.
const KNOWN: Record<string, string> = {
  'Audio Flamingo 3': 'audio-flamingo-3',
  'GLM-4-Voice': 'glm-4-voice-9b',
  SALMONN: 'salmonn',
  'Baichuan-Audio-Instruct': 'baichuan-audio-instruct',
  'Qwen2-Audio-Instruct': 'qwen2-audio-7b-instruct',
  'MiMo-Audio': 'mimo-audio-7b-instruct',
  'Kimi-Audio-Instruct': 'kimi-audio-7b-instruct',
  'Baichuan-Omni-1.5': 'baichuan-omni-1-5',
  'Qwen2.5-Omni': 'qwen2-5-omni-7b',
  'Qwen3-Omni-Instruct': 'qwen3-omni-30b-a3b',
  'Gemini-2.5-Flash': 'gemini-2-5-flash-jun-2025',
};

function mapRow(raw: string): { model: string; setting?: string } {
  if (/\(think mode\)$/i.test(raw)) {
    const base = raw.replace(/\s*\(think mode\)$/i, '').trim();
    return { model: base, setting: 'thinking' };
  }
  if (/^GPT-4o-Audio$/i.test(raw)) return { model: 'GPT-4o-Audio-Preview (2025-06-03)' };
  if (/^Voxtral-Mini$/i.test(raw)) return { model: 'Voxtral-Mini-3B-2507' };
  return { model: raw };
}

export default {
  benchmark: 'sonicbench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from SonicBench (arXiv:2601.11039, Tables 3 and 6), available under the arXiv perpetual non-exclusive license.',
  parts: {
    pitch: { name: 'Pitch', group: 'Spectral & Amplitude' },
    brightness: { name: 'Brightness', group: 'Spectral & Amplitude' },
    loudness: { name: 'Loudness', group: 'Spectral & Amplitude' },
    velocity: { name: 'Velocity', group: 'Spectral & Amplitude' },
    duration: { name: 'Duration', group: 'Temporal' },
    tempo: { name: 'Tempo', group: 'Temporal' },
    direction: { name: 'Direction', group: 'Spatial & Environment' },
    distance: { name: 'Distance', group: 'Spatial & Environment' },
    reverberation: { name: 'Reverberation', group: 'Spatial & Environment' },
    texture: { name: 'Texture', group: 'Timbre' },
    timbre: { name: 'Timbre', group: 'Timbre' },
    counting: { name: 'Counting', group: 'Scene Level' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxSpanTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3:/i.test(t.caption) &&
        t.rows.some((r) => /Qwen3-Omni-Instruct/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('sonicbench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (
        !raw ||
        isRefRow(raw) ||
        /^(Random Guess|Human$|%abstention|Large Audio|Omni Language)/i.test(raw)
      ) {
        continue;
      }
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 13) continue;
      const [
        pitch,
        brightness,
        loudness,
        velocity,
        duration,
        tempo,
        direction,
        distance,
        reverberation,
        texture,
        timbre,
        counting,
        avg,
      ] = nums;
      const { model, setting } = mapRow(raw);
      rows.push({
        model,
        score: round(avg * 100, 1),
        ...(setting ? { setting } : {}),
        metrics: {
          pitch: round(pitch * 100, 1),
          brightness: round(brightness * 100, 1),
          loudness: round(loudness * 100, 1),
          velocity: round(velocity * 100, 1),
          duration: round(duration * 100, 1),
          tempo: round(tempo * 100, 1),
          direction: round(direction * 100, 1),
          distance: round(distance * 100, 1),
          reverberation: round(reverberation * 100, 1),
          texture: round(texture * 100, 1),
          timbre: round(timbre * 100, 1),
          counting: round(counting * 100, 1),
        },
      });
    }
    if (rows.length !== 36) throw new Error(`sonicbench: expected 36 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
