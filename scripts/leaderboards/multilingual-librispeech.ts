// Multilingual LibriSpeech (MLS) evaluates automatic speech recognition on read LibriVox audiobooks across eight languages.
// Reads Table 6 from the MLS arXiv HTML paper, reporting unweighted mean Test WER (lower is better) across all eight languages for each decoding baseline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2012.03411';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'multilingual-librispeech',
  url: 'https://arxiv.org/abs/2012.03411',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean Test Word Error Rate (WER, lower is better) across eight MLS languages from Table 6 for monolingual baseline decoders.',
  parts: {
    english: 'English',
    german: 'German',
    dutch: 'Dutch',
    french: 'French',
    spanish: 'Spanish',
    italian: 'Italian',
    portuguese: 'Portuguese',
    polish: 'Polish',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.includes('Viterbi') && t[0]?.includes('5-gram LM') && t[1]?.[0] === 'Language',
    );
    if (!table) throw new Error('MLS Table 6 missing');
    const decoders: [string, number][] = [
      ['Transformer AM (Viterbi)', 2],
      ['Transformer AM (Zero LM)', 4],
      ['Transformer AM (5-gram LM)', 6],
    ];
    const langs: [string, string][] = [
      ['English', 'english'],
      ['German', 'german'],
      ['Dutch', 'dutch'],
      ['French', 'french'],
      ['Spanish', 'spanish'],
      ['Italian', 'italian'],
      ['Portuguese', 'portuguese'],
      ['Polish', 'polish'],
    ];
    const rows: LeaderboardRow[] = [];
    for (const [model, col] of decoders) {
      const metrics: Record<string, number> = {};
      const vals: number[] = [];
      for (const [langName, key] of langs) {
        const row = table.find((r) => (r[0] ?? '').trim() === langName);
        const v = num(row?.[col]);
        if (v !== undefined) {
          metrics[key] = v;
          vals.push(v);
        }
      }
      if (vals.length !== langs.length) continue;
      rows.push({
        model,
        score: r2(vals.reduce((a, b) => a + b, 0) / vals.length),
        metrics,
      });
    }
    return checked(rows, 3);
  },
};

export default board;
