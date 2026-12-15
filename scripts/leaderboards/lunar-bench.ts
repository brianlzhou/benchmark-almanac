import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  if (/^ChatGPT-o3$/i.test(raw)) return 'o3';
  if (/^GPT-o1$/i.test(raw)) return 'o1';
  if (/^ChatGPT-4o$/i.test(raw)) return 'GPT-4o (snapshot unspecified)';
  return guardSnapshot(raw);
}

const board: Leaderboard = {
  benchmark: 'lunar-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.83/',
  feed: 'https://aclanthology.org/2026.findings-acl.83.pdf',
  terms: 'Table 2 from the Lunar-Bench paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Overall pass@1 accuracy on Lunar-Bench L1 mission planning tasks.',
  stats: {
    collab: { name: 'Collaboration', unit: '%' },
    nav: { name: 'Navigation', unit: '%' },
    collect: { name: 'Collection', unit: '%' },
    energy: { name: 'Energy', unit: '%' },
    comm: { name: 'Communication', unit: '%' },
    esi: { name: 'ESI Composite Score', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Overall\s+Collab\.\s+Nav\.\s+Collect\.\s+Energy\s+Comm\./, /Human Evaluation|Table 2:/, 9000);
    const parsed = parsePdfRows(sec, { minNums: 11, maxNums: 11 });
    return parsed.map((r) => ({
      model: normalizeModel(r.label),
      score: r.nums[0],
      metrics: {
        collab: r.nums[1],
        nav: r.nums[2],
        collect: r.nums[3],
        energy: r.nums[4],
        comm: r.nums[5],
        esi: r.nums[10],
      },
    }));
  },
};

export default board;
