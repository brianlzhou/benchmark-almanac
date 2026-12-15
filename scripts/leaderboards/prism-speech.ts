import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween, parsePdfRows } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.825.pdf';

const board: Leaderboard = {
  benchmark: 'prism-speech',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.825/',
  feed: FEED,
  terms: 'Table 3 from the PRiSM ACL 2026 paper (2026.acl-long.825, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean intrinsic Phone Feature Error Rate (PFER, %, lower is better) across Seen Languages Avg and Unseen Languages Avg from Table 3.',
  aliases: {
    // Table 2 and References explicitly cite Xu et al. (2025), arXiv:2509.17765 (Qwen3-Omni-30B-A3B).
    'Qwen3-Omni-Instruct': 'qwen3-omni-30b-a3b',
  },
  parts: {
    seenAvg: { name: 'Seen Languages Avg', group: 'Split' },
    unseenAvg: { name: 'Unseen Languages Avg', group: 'Split' },
    prTmt: { name: 'TIMIT (PR-tmt)', group: 'Dataset' },
    prArc: { name: 'L2-ARCTIC (PR-arc)', group: 'Dataset' },
    prSaa: { name: 'Speech Accent Archive (PR-saa)', group: 'Dataset' },
    prDrc: { name: 'DoReCo (PR-drc)', group: 'Dataset' },
    prVox: { name: 'VoxAngeles (PR-vox)', group: 'Dataset' },
    prTsm: { name: 'Tusom2021 (PR-tsm)', group: 'Dataset' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Variation of Seen Language\s+Unseen Languages/, /Table 3:\s*PFER of the intrinsic evaluation/i, 5000);
    const parsed = parsePdfRows(sec, { minNums: 8, maxNums: 8 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const [prTmt, prArc, prSaa, seenAvg, prDrc, prVox, prTsm, unseenAvg] = r.nums;
      const score = round((seenAvg + unseenAvg) / 2, 2);
      rows.push({
        model: guardSnapshot(r.label),
        score,
        metrics: {
          seenAvg: round(seenAvg, 2),
          unseenAvg: round(unseenAvg, 2),
          prTmt: round(prTmt, 2),
          prArc: round(prArc, 2),
          prSaa: round(prSaa, 2),
          prDrc: round(prDrc, 2),
          prVox: round(prVox, 2),
          prTsm: round(prTsm, 2),
        },
      });
    }
    if (rows.length !== 9) throw new Error(`prism-speech: expected 9 rows from Table 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
