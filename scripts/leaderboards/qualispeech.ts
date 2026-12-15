import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2025.acl-long.1150.pdf';

const board: Leaderboard = {
  benchmark: 'qualispeech',
  static: 'paper',
  url: 'https://arxiv.org/abs/2503.20290',
  feed: FEED,
  terms: 'Table 1 from the QualiSpeech ACL 2025 paper (2025.acl-long.1150, ACL Anthology, CC BY 4.0).',
  headline: 'Overall speech quality Pearson correlation coefficient (PCC) for zero-shot auditory LLMs from Table 1, with per-aspect PCC scores in parts.',
  parts: {
    noise: { name: 'Noise', group: 'Acoustic Aspect', unit: 'score' },
    distortion: { name: 'Distortion', group: 'Acoustic Aspect', unit: 'score' },
    speed: { name: 'Speed', group: 'Acoustic Aspect', unit: 'score' },
    continuity: { name: 'Continuity', group: 'Acoustic Aspect', unit: 'score' },
    effort: { name: 'Listening Effort', group: 'Acoustic Aspect', unit: 'score' },
    naturalness: { name: 'Naturalness', group: 'Acoustic Aspect', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Noise\s+Distortion\s+Speed\s+Continuity\s+Effort\s+Naturalness\s+Overall/,
      /Table 1:\s*Open-source auditory LLMs/i,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+((?:(?:-?\d+\.\d+|nan)\s+){6}-?\d+\.\d+)\s*$/i,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      if (isRefRow(rawName)) continue;
      const toks = m[2].trim().split(/\s+/);
      if (toks.length !== 7) continue;
      const overall = Number(toks[6]);
      if (!Number.isFinite(overall)) continue;
      const keys = ['noise', 'distortion', 'speed', 'continuity', 'effort', 'naturalness'];
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => {
        if (!/^nan$/i.test(toks[i])) {
          const v = Number(toks[i]);
          if (Number.isFinite(v)) metrics[k] = v;
        }
      });
      rows.push({
        model: guardSnapshot(rawName),
        score: overall,
        metrics,
      });
    }
    if (rows.length !== 5) throw new Error(`qualispeech: expected 5 rows from Table 1, got ${rows.length}`);
    return rows;
  },
};

export default board;
