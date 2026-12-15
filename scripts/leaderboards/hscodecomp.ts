// HSCodeComp tests hierarchical customs tariff classification into 10-digit Harmonized System
// codes. Table 1 reports classification accuracy (%) at 2-digit, 4-digit, 6-digit, 8-digit, and
// 10-digit levels for standalone foundation models (as LLM or VLM) and six open-source search
// agent harnesses backed by GPT-5. Full 10-digit accuracy is the headline metric the paper ranks
// by, with 2-digit through 8-digit accuracies kept in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.937.pdf';

const cleanName = (s: string) => {
  const base = s.replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (/^Kimi-K2$/i.test(base)) return 'Kimi-K2 (snapshot unspecified)';
  if (/^O3-mini$/i.test(base)) return 'o3-mini';
  return base;
};

const board: Leaderboard = {
  benchmark: 'hscodecomp',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.937/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.acl-long.937/.',
  headline: 'Full 10-digit HS code classification accuracy (%) from Table 1, with coarser 2-digit to 8-digit levels in parts.',
  harnesses: 'system',
  parts: {
    digit2: { name: '2-digit (Chapter)', group: 'Hierarchy level', unit: '%' },
    digit4: { name: '4-digit (Heading)', group: 'Hierarchy level', unit: '%' },
    digit6: { name: '6-digit (Subheading)', group: 'Hierarchy level', unit: '%' },
    digit8: { name: '8-digit', group: 'Hierarchy level', unit: '%' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const block = pdf.split('Table 1. Performance comparison of various foundation models')[0]?.split('\f').at(-1) ?? '';
    if (!block.includes('LLM/VLM-Only') || !block.includes('Open-source Agent System')) {
      throw new Error('HSCodeComp Table 1 missing');
    }
    const rows: LeaderboardRow[] = [];
    let inAgents = false;
    for (const line of block.split('\n')) {
      if (line.includes('Open-source Agent System')) {
        inAgents = true;
        continue;
      }
      const m = line.trim().match(/^(.+?)\s+(VLM|LLM)\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})$/);
      if (!m) continue;
      const name = cleanName(m[1]);
      const setting = m[2];
      const [digit2, digit4, digit6, digit8, score] = [m[3], m[4], m[5], m[6], m[7]].map(Number);
      const metrics = { digit2, digit4, digit6, digit8 };
      if (inAgents) {
        rows.push({ model: 'GPT-5', harness: name, setting, score, metrics });
      } else {
        rows.push({ model: name, setting, score, metrics });
      }
    }
    return checked(rows, 19);
  },
};

export default board;
