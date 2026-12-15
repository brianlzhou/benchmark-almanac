// AGORA evaluates archive-grounded workplace document reasoning across 362 questions in 8 professional domains.
// Table 3 reports per-domain and overall accuracy (%) across 8 models running inside the mini-swe-agent harness.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  parsePdfRows,
  pdfText,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1237.pdf';

const DOMAIN_KEYS = ['agri', 'arch', 'biz', 'edu', 'fin', 'health', 'law', 'tech'] as const;

const board: Leaderboard = {
  benchmark: 'agora-workplace',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1237/',
  feed: FEED,
  terms: 'Tables 2 and 3 from the AGORA EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  reference: ['mini-SWE-agent'],
  parts: {
    agri: { name: 'Agriculture, Resources & Energy', unit: '%' },
    arch: { name: 'Architecture, Construction, Real Estate & Facilities', unit: '%' },
    biz: { name: 'Business, Management, Marketing & Sales', unit: '%' },
    edu: { name: 'Education, Science & Academia', unit: '%' },
    fin: { name: 'Finance & Economics', unit: '%' },
    health: { name: 'Healthcare & Medicine', unit: '%' },
    law: { name: 'Law', unit: '%' },
    tech: { name: 'Technology, Software & Manufacturing', unit: '%' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Model\s+Agri\s+Arch\s+Biz\s+Edu\s+Fin\s+Health\s+Law\s+Tech\s+Overall/,
      /Table 3:\s*Per-domain and overall accuracy \(%\) on AGORA\./,
      3000,
    );
    const parsed = parsePdfRows(sec, { minNums: 9, maxNums: 9 });
    const rows: LeaderboardRow[] = parsed.map((r) => ({
      model: guardSnapshot(cleanCell(r.label)),
      harness: 'mini-SWE-agent',
      score: r.nums[8],
      metrics: Object.fromEntries(DOMAIN_KEYS.map((k, i) => [k, r.nums[i]])),
    }));
    if (rows.length < 8) throw new Error(`agora-workplace: expected >= 8 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
