import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2025.emnlp-main.1756.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'GPT-4o (snapshot unspecified)',
  'GPT-4o-mini': 'GPT-4o-mini (snapshot unspecified)',
  'GPT-4': 'GPT-4 (snapshot unspecified)',
  'GPT-3.5': 'GPT-3.5-Turbo (snapshot unspecified)',
  'LLaMA3.370B': 'Llama-3.3-70B-Instruct',
  'LLaMA-3.3-70B': 'Llama-3.3-70B-Instruct',
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'LLaMA-3.1-8B': 'Llama-3.1-8B-Instruct',
  'mixtral-8x7B': 'Mixtral-8x7B-Instruct',
  'aya-23-8B': 'Aya-23-8B',
  'jais-13B': 'Jais-13B-Chat',
  'Jais-13B Chat': 'Jais-13B-Chat',
};

const board: Leaderboard = {
  benchmark: 'tounsibench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.1756/',
  feed: FEED,
  terms: 'Table 4 from the TounsiBench EMNLP 2025 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Average Tunisian Arabic usage score (0 to 2 scale) under the calibrated GPT-4o judge from Table 4, with Quality, Correctness, and Relevance Elo ratings in stats.',
  stats: {
    qualityElo: { name: 'Quality Elo', unit: 'elo' },
    correctnessElo: { name: 'Correctness Elo', unit: 'elo' },
    relevanceElo: { name: 'Relevance Elo', unit: 'elo' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Rank\s+Quality\s+Quality ELO\s+Correctness/, /Table 4:\s*Final leaderboard/, 3000);
    const qual = new Map<string, number>();
    const corr = new Map<string, number>();
    const rel = new Map<string, number>();
    const tun = new Map<string, number>();
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*\d+\s+(\S+)\s+(-?\d+\.\d+)\s+(\S+)\s+(-?\d+\.\d+)\s+(\S+)\s+(-?\d+\.\d+)\s+(\S+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      qual.set(m[1], Number(m[2]));
      corr.set(m[3], Number(m[4]));
      rel.set(m[5], Number(m[6]));
      tun.set(m[7], Number(m[8]));
    }
    const rows: LeaderboardRow[] = [];
    for (const [raw, score] of tun) {
      const metrics: Record<string, number> = {};
      if (qual.has(raw)) metrics.qualityElo = qual.get(raw)!;
      if (corr.has(raw)) metrics.correctnessElo = corr.get(raw)!;
      if (rel.has(raw)) metrics.relevanceElo = rel.get(raw)!;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error('TounsiBench Table 4 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
