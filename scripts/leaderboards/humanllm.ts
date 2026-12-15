import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1783.pdf';

const board: Leaderboard = {
  benchmark: 'humanllm',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1783/',
  feed: FEED,
  terms: 'Table 2 from the HumanLLM ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'The paper reports Individual Pattern Expression (IPE) and Multi-Pattern Dynamics (MPD) separately, so this is their plain mean across both checklist scores.',
  stats: {
    ipe: { name: 'Individual Pattern Expression', unit: 'score', better: 'higher' },
    mpd: { name: 'Multi-Pattern Dynamics', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+IPE\s+MPD/, /Table 2:\s*Main results on IPE/, 4000);

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      // Right-column table inside a two-column PDF page
      const m = line.match(/\s{2,}([A-Za-z][A-Za-z0-9.\- ]{2,28}?)\s+(\d+(?:\.\d+)?)±\d+(?:\.\d+)?\s+(\d+(?:\.\d+)?)±\d+(?:\.\d+)?\s*$/);
      if (!m) continue;
      const rawModel = cleanCell(m[1]);
      if (!rawModel || (/^Human$/i.test(rawModel)) || (!/^HumanLLM/i.test(rawModel) && isRefRow(rawModel))) continue;
      const ipe = Number(m[2]);
      const mpd = Number(m[3]);
      rows.push({
        model: guardSnapshot(rawModel),
        score: round((ipe + mpd) / 2, 2),
        trials: 3,
        metrics: { ipe, mpd },
      });
    }
    return rows;
  },
};

export default board;
