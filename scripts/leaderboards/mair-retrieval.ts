import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2024.emnlp-main.778.pdf';

const board: Leaderboard = {
  benchmark: 'mair-retrieval',
  static: 'paper',
  url: 'https://arxiv.org/abs/2410.10127',
  feed: FEED,
  terms: 'Table 2 from the MAIR EMNLP 2024 paper (2024.emnlp-main.778, ACL Anthology, CC BY 4.0).',
  headline: 'Overall nDCG@10 with instruction input across 126 retrieval tasks from Table 2, with per-domain instructed nDCG@10 in parts and no-instruction overall nDCG@10 in stats.',
  harnesses: 'system',
  parts: {
    web: { name: 'Web', group: 'Domain', unit: 'score' },
    academic: { name: 'Academic', group: 'Domain', unit: 'score' },
    legal: { name: 'Legal', group: 'Domain', unit: 'score' },
    medical: { name: 'Medical', group: 'Domain', unit: 'score' },
    finance: { name: 'Finance', group: 'Domain', unit: 'score' },
    code: { name: 'Code', group: 'Domain', unit: 'score' },
  },
  stats: {
    noInstrAvg: { name: 'No-Instruction Overall nDCG@10', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Model\s+Avg\s+Web\s+Academic\s+Legal\s+Medical\s+Finance\s+Code/,
      /Table 2:\s*Main Results \(nDCG@10\)/i,
      5000,
    );
    let seenBgeBase = false;
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z0-9][A-Za-z0-9.\-♠]+)\s+((?:(?:\d+\.\d+|-)\s+){13}(?:\d+\.\d+|-))\s*$/,
      );
      if (!m) continue;
      let rawName = m[1].replace(/♠/g, '').trim();
      if (isRefRow(rawName)) continue;
      // Table 2 prints "bge-base-en-v1.5" twice; Table 5 confirms the second row is bge-large-en-v1.5.
      if (rawName === 'bge-base-en-v1.5') {
        if (seenBgeBase) rawName = 'bge-large-en-v1.5';
        seenBgeBase = true;
      }
      const toks = m[2].trim().split(/\s+/);
      if (toks.length !== 14) continue;
      // Only include the 19 models evaluated with instructions (MAIR's instructed IR evaluation).
      if (toks[1] === '-') continue;
      const numAt = (i: number) => Number(toks[i]);
      const noInstrAvg = numAt(0);
      const instrAvg = numAt(1);
      let harness: string | undefined;
      if (/^gpt-3\.5-turbo$/i.test(rawName)) {
        harness = 'RankGPT';
      }
      rows.push({
        model: guardSnapshot(rawName),
        harness,
        score: instrAvg,
        metrics: {
          web: numAt(3),
          academic: numAt(5),
          legal: numAt(7),
          medical: numAt(9),
          finance: numAt(11),
          code: numAt(13),
          noInstrAvg,
        },
      });
    }
    if (rows.length !== 19) throw new Error(`mair-retrieval: expected 19 instructed rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
