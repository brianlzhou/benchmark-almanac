import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.29.pdf';

const MODELS = [
  'GPT-4o (snapshot unspecified)',
  'GPT-4.1',
  'DeepSeek-R1 (snapshot unspecified)',
  'o3',
  'o4-mini',
  'Gemini 2.5 Pro (snapshot unspecified)',
  'Llama-3.1-70B',
];

const board: Leaderboard = {
  benchmark: 'intrabench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.29/',
  feed: FEED,
  terms: 'Table 2 from the IntraBench ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  harnesses: 'system',
  headline: 'Cross-domain macro-averaged accuracy (%) across five STEM domains for seven backbone LLMs across RAG and literature-review agent harnesses (Table 2).',
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Method\s+GPT-4o\s+GPT-4\.1\s+DS-R1/, /Table 2:\s*Cross-domain accuracy/, 5000);
    const parsed = parsePdfRows(sec, { minNums: 7, maxNums: 7 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const harness = r.label.replace(/^(?:RAG|Agent)\s+/i, '').replace(/\s*\(Ours\)\s*$/i, '').trim();
      if (!harness || /^Method$/i.test(harness)) continue;
      for (let i = 0; i < MODELS.length; i++) {
        const val = r.nums[i];
        if (Number.isFinite(val)) {
          rows.push({ model: guardSnapshot(MODELS[i]), harness, score: val });
        }
      }
    }
    if (rows.length < 70) throw new Error('IntraBench Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
