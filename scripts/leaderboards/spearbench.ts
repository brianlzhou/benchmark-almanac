import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2607.05365';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'spearbench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from SPEARBench (arXiv:2607.05365, Table III), arXiv perpetual non-exclusive license.',
  parts: {
    utmos: { name: 'Speech Quality (UTMOS)', group: 'Quality', unit: 'score', better: 'higher' },
    emotional_naturalness: { name: 'Emotional Naturalness', group: 'Emotions', unit: 'score', better: 'higher' },
  },
  stats: {
    wer: { name: 'Word Error Rate (WER)', unit: '%', better: 'lower' },
    cer: { name: 'Character Error Rate (CER)', unit: '%', better: 'lower' },
    latency_ms: { name: 'Response Latency', unit: 'ms', better: 'lower' },
  },
  headline:
    'Turn-Taking Naturalness average score from Table III of SPEARBench (arXiv:2607.05365), with UTMOS speech quality and Emotional Naturalness in parts and WER, CER, and response latency in stats. Higher is better. Human baseline is excluded, and undated Gemini-2.5-flash-native-audio remains unlinked.',
  aliases: {
    'Gemini-3.1-flash-live': 'gemini-3-1-flash-live',
    'GPT-realtime-2': 'gpt-realtime-2',
    'Qwen2.5-Omni-7B': 'qwen2-5-omni-7b',
    'Qwen3-Omni-30B-A3B-Instruct': 'qwen3-omni-30b-a3b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /TABLE III\s*:\s*SPEARBench results/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'GPT-realtime-2'),
    );
    if (!tbl) throw new Error('spearbench: Table III not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(Models|Human|Speech quality)$/i.test(raw) || isRefRow(raw)) continue;
      const cells = r.slice(1);
      if (cells.length < 15) continue;
      const utmos = firstNum(cells[0]);
      const wer = firstNum(cells[1]);
      const cer = firstNum(cells[2]);
      const latency = firstNum(cells[3]);
      const turnNat = firstNum(cells[6]);
      const emoNat = firstNum(cells[10]);
      if (
        utmos === undefined ||
        wer === undefined ||
        cer === undefined ||
        latency === undefined ||
        turnNat === undefined ||
        emoNat === undefined
      ) {
        continue;
      }
      const model =
        raw === 'Gemini-2.5-flash-native-audio'
          ? 'Gemini-2.5-flash-native-audio (undated)'
          : raw;
      rows.push({
        model,
        score: turnNat,
        metrics: {
          utmos,
          emotional_naturalness: emoNat,
          wer,
          cer,
          latency_ms: latency,
        },
      });
    }
    if (rows.length !== 7) throw new Error(`spearbench: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
