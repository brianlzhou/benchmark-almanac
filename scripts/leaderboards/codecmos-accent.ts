// Table 1 gives system means. Each subjective measure has its own 95% interval.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2603.14328';
const header = 'System|S-NAT|S-SPK-SIM|S-ACC-SIM|O-WER|O-SPK-SIM|O-ACC-SIM|O-UTMOS';

const systems = [
  'NanoCodec', 'FACodec', 'NeuCodec', 'SNAC', 'Mimi 4.4kbps', 'WavTokenizer 40hz', 'DAC 6kbps',
  'SpeechTokenizer 2 layers', 'Encodec 1.5kbps', 'CosyVoice 2', 'OpenAudio s1 mini', 'Llasa-1B',
  'Chatterbox', 'NeuTTS Air', 'IndexTTS2', 'TorToiSe', 'VoiceStar', 'XTTS', 'MaskGCT', 'VevoTTS',
  'FireRedTTS', 'MetaVoice', 'VALL-E-X', 'Orpheus-TTS',
];

function rating(cell: string) {
  // The HTML reader takes the TeX spelling from MathML's alttext.
  const match = cell.match(/^(\d\.\d{3})\s*(?:\\pm|±)\s*(\d\.\d{3})$/);
  if (!match) throw new Error('Missing CodecMOS mean or interval');
  const mean = Number(match[1]), margin = Number(match[2]);
  if (mean < 1 || mean > 5 || !(margin > 0)) throw new Error('Invalid CodecMOS rating');
  return { mean, low: Number((mean - margin).toFixed(3)), high: Number((mean + margin).toFixed(3)) };
}

export function codecMOSRows(html: string): LeaderboardRow[] {
  const tables = [...html.matchAll(/<figure\b[^>]*>([\s\S]*?)<\/figure>/gi)].flatMap(([, body]) => {
    const caption = text(body.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1] ?? '');
    if (!/^Table 1\s*:\s*System-level evaluation results/i.test(caption) ||
        !/95\s*\\?%\s+confidence intervals/i.test(caption)) return [];
    return paperTables(body).map(grid);
  });
  const table = tables[0];
  if (tables.length !== 1 || table?.[0]?.join('|') !== header ||
      table.length !== systems.length + 2 || table[1]?.length !== 8 || table[1][0] !== 'Ground Truth')
    throw new Error('CodecMOS Table 1 caption, header or row count changed');
  const rows = table.slice(2).map((row, index) => {
    if (row.length !== 8 || row.slice(4).some(cell => !/^\d+\.\d{3}$/.test(cell) || !Number.isFinite(Number(cell))))
      throw new Error('Invalid CodecMOS objective measures');
    const model = row[0].replace(/\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]$/, '').trim();
    if (model !== systems[index]) throw new Error('CodecMOS Table 1 system or order changed at ' + systems[index]);
    const natural = rating(row[1]), speaker = rating(row[2]), accent = rating(row[3]);
    return {
      model, score: natural.mean, low: natural.low, high: natural.high,
      metrics: {
        speakerSimilarity: speaker.mean, speakerSimilarityLow: speaker.low, speakerSimilarityHigh: speaker.high,
        accentSimilarity: accent.mean, accentSimilarityLow: accent.low, accentSimilarityHigh: accent.high,
        objectiveWer: Number(row[4]), objectiveSpeakerSimilarity: Number(row[5]),
        objectiveAccentSimilarity: Number(row[6]), objectiveUtmos: Number(row[7]),
      },
    };
  });
  return checked(rows, systems.length);
}

const board: Leaderboard = {
  benchmark: 'codecmos-accent', static: 'paper',
  url: 'https://arxiv.org/abs/2603.14328', feed: FEED,
  terms: 'The paper is published under CC BY 4.0. https://creativecommons.org/licenses/by/4.0/',
  stats: {
    speakerSimilarity: { name: 'S-SPK-SIM', unit: 'rating', better: 'higher' },
    accentSimilarity: { name: 'S-ACC-SIM', unit: 'rating', better: 'higher' },
    objectiveWer: { name: 'O-WER', unit: '%', better: 'lower' },
    objectiveSpeakerSimilarity: { name: 'O-SPK-SIM', unit: 'score', better: 'higher' },
    objectiveAccentSimilarity: { name: 'O-ACC-SIM', unit: 'score', better: 'higher' },
    objectiveUtmos: { name: 'O-UTMOS', unit: 'rating', better: 'higher' },
  },
  async fetch() {
    return codecMOSRows(await paperHtml(FEED));
  },
};
export default board;
