import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-eacl.33.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2509.24613';

function normalizeSmallCaps(raw: string): string {
  const s = raw.replace(/\([^)]*\)\s*$/, '').trim();
  const compact = s.replace(/\s+/g, '');
  if (/^SENSEVOICE-SMALL$/i.test(compact)) return 'SenseVoice-Small';
  if (/^WHISPER-TINY$/i.test(compact)) return 'Whisper-Tiny';
  if (/^WHISPER-BASE$/i.test(compact)) return 'Whisper-Base';
  if (/^WHISPER-SMALL$/i.test(compact)) return 'Whisper-Small';
  if (/^WHISPER-MEDIUM$/i.test(compact)) return 'Whisper-Medium';
  if (/^WHISPER-LARGE$/i.test(compact)) return 'Whisper-Large';
  if (/^SEAMLESS-M4T-V2-LARGE$/i.test(compact)) return 'SeamlessM4T-v2-Large';
  if (/^GEMMA-3N$/i.test(compact)) return 'Gemma-3n-E4B';
  if (/^AUDIO-FLAMINGO-3$/i.test(compact)) return 'Audio-Flamingo-3';
  if (/^GPT-4O-TRANSCRIBE$/i.test(compact)) return 'GPT-4o-transcribe';
  return s;
}

function parseParamsBillions(tok: string): number | undefined {
  const m = tok.match(/^(\d+(?:\.\d+)?)([MB])$/i);
  if (!m) return undefined;
  const v = Number(m[1]);
  return m[2].toUpperCase() === 'B' ? v : Number((v / 1000).toFixed(4));
}

export default {
  benchmark: 'hike-cs-asr',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from HiKE (EACL 2026 Findings, 2026.findings-eacl.33, Table 2), licensed under CC BY 4.0.',
  parts: {
    mer_word: { name: 'Word-Level CS (MER)', group: 'MER', unit: '%', better: 'lower' },
    mer_phrase: { name: 'Phrase-Level CS (MER)', group: 'MER', unit: '%', better: 'lower' },
    mer_sentence: { name: 'Sentence-Level CS (MER)', group: 'MER', unit: '%', better: 'lower' },
    pier_word: { name: 'Word-Level CS (PIER)', group: 'PIER', unit: '%', better: 'lower' },
    pier_phrase: { name: 'Phrase-Level CS (PIER)', group: 'PIER', unit: '%', better: 'lower' },
    pier_sentence: { name: 'Sentence-Level CS (PIER)', group: 'PIER', unit: '%', better: 'lower' },
  },
  stats: {
    pier_overall: { name: 'Overall PIER', unit: '%', better: 'lower' },
  },
  aliases: {
    'SeamlessM4T-v2-Large': 'seamlessm4t-v2-large',
    'Gemma-3n-E4B': 'gemma-3n-e4b',
    'Audio-Flamingo-3': 'audio-flamingo-3',
    'GPT-4o-transcribe': 'gpt-4o-transcribe',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Mixed Error Rate \(MER\)\s+Point of Interest Error Rate/i,
      /Table 2:\s*Benchmark Results/i,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?\(\s*[^)]+\d{4}\s*\))\s+(\d+(?:\.\d+)?[MB]|N\/A)\s+((?:\d+(?:\.\d+)?\s+){9}\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const model = guardSnapshot(normalizeSmallCaps(m[1]));
      const params = parseParamsBillions(m[2]);
      const nums = m[3].trim().split(/\s+/).map(Number);
      if (nums.length !== 10) continue;
      const [merWord, merPhrase, merSentence, merOverall, pierWord, pierPhrase, pierSentence, pierOverall] = nums;
      rows.push({
        model,
        ...(params !== undefined ? { params } : {}),
        score: merOverall,
        metrics: {
          mer_word: merWord,
          mer_phrase: merPhrase,
          mer_sentence: merSentence,
          pier_word: pierWord,
          pier_phrase: pierPhrase,
          pier_sentence: pierSentence,
          pier_overall: pierOverall,
        },
      });
    }
    if (rows.length !== 10) throw new Error(`hike-cs-asr: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
