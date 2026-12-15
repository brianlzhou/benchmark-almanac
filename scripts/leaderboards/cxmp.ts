// CxMP tests constructional meaning understanding using minimal pairs of plausible and implausible
// English continuations across nine grammatical constructions. Table 2 compares four masked and
// causal language models on overall accuracy, reported as 0 to 1 proportions in the paper and
// scaled to percentages (0 to 100) here.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.2132.pdf';

const board: Leaderboard = {
  benchmark: 'cxmp',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.2132/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.acl-long.2132/.',
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('Table 2: Scores of MLM and CLM models')[0]?.split('\f').at(-1) ?? '';
    const lines = page.split('\n');
    const hi = lines.findIndex((l) => /Model\s+Model size\s+Data size\s+Score/.test(l));
    if (hi < 0) throw new Error('CxMP Table 2 missing');
    const col = Math.max(0, lines[hi].indexOf('Model') - 2);
    const rows: LeaderboardRow[] = [];
    for (const rawLine of lines.slice(hi + 1)) {
      const s = rawLine.slice(col).trim();
      const m = s.match(/^([A-Za-z0-9._-]+)\s+\((MLM|CLM)\)\s+(\d+)M\s+\d+G\s+(0\.\d{3})$/);
      if (!m) continue;
      rows.push({
        model: m[1],
        params: Number((Number(m[3]) / 1000).toFixed(3)),
        score: Number((Number(m[4]) * 100).toFixed(1)),
      });
    }
    return checked(rows, 4);
  },
};

export default board;
