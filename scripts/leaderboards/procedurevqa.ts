import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.850.pdf';

const board: Leaderboard = {
  benchmark: 'procedurevqa',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.850/',
  feed: FEED,
  terms: 'Table 2 from the ProcedureVQA Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Zero-shot visual procedural next-step accuracy (%) from Table 2, with chain-of-thought prompting accuracy in stats.',
  stats: {
    cotAcc: { name: 'Chain-of-Thought Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+Zero-Shot\s+CoT/, /Table 2:\s*The results/, 2500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw) || /^Model$/i.test(raw)) continue;
      rows.push({
        model: guardSnapshot(raw),
        score: Number(m[2]),
        metrics: { cotAcc: Number(m[3]) },
      });
    }
    if (rows.length < 6) throw new Error('ProcedureVQA Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
