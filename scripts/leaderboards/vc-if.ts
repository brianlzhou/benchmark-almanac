import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1240.pdf';

const board: Leaderboard = {
  benchmark: 'vc-if',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1240/',
  feed: FEED,
  terms: 'Table 3 from the VC-IF Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall instruction-following compliance rate across single-constraint, multiple-constraint, and multi-turn visual constraints.',
  parts: {
    singleTextual: { name: 'Single Textual', group: 'Constraint Type' },
    singleVisual: { name: 'Single Visual', group: 'Constraint Type' },
    multiMixed: { name: 'Multiple Mixed', group: 'Constraint Type' },
    multiTextual: { name: 'Multiple Textual', group: 'Constraint Type' },
    turnMixed: { name: 'Multi-Turn Mixed', group: 'Constraint Type' },
    turnTextual: { name: 'Multi-Turn Textual', group: 'Constraint Type' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 3:\s*Leaderboard of LVLMs on VC-IF/, /Table 4:\s*General utility/, 5000);

    const rows: LeaderboardRow[] = [];
    let lastBaseModel = '';
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}(?:–|-|(\d+(?:\.\d+)?)B)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      let rawModel = cleanCell(m[1]);
      if (!rawModel || isRefRow(rawModel)) continue;
      if (/^\+\s*VC-PO/i.test(rawModel)) {
        rawModel = `${lastBaseModel} + VC-PO`;
      } else {
        lastBaseModel = rawModel;
      }
      const params = m[2] ? Number(m[2]) : undefined;
      rows.push({
        model: guardSnapshot(rawModel),
        ...(params !== undefined ? { params } : {}),
        score: Number(m[9]),
        metrics: {
          singleTextual: Number(m[3]),
          singleVisual: Number(m[4]),
          multiMixed: Number(m[5]),
          multiTextual: Number(m[6]),
          turnMixed: Number(m[7]),
          turnTextual: Number(m[8]),
        },
      });
    }
    return rows;
  },
};

export default board;
