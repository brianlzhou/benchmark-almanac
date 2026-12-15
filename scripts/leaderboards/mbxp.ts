// MBXP evaluates multilingual code generation by transpiling MBPP problems and test suites across more than 10 programming languages.
// Reads Table 6 from the MBXP arXiv HTML paper, reporting the unweighted mean greedy pass@1 (%) across six core languages (Python, Java, JavaScript, Kotlin, Ruby, PHP).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2210.14868';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'mbxp',
  url: 'https://arxiv.org/abs/2210.14868',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean greedy pass@1 (%) across Python, Java, JavaScript, Kotlin, Ruby, and PHP from Table 6.',
  parts: {
    python: 'Python',
    java: 'Java',
    javascript: 'JavaScript',
    kotlin: 'Kotlin',
    ruby: 'Ruby',
    php: 'PHP',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Model Family' && t[0]?.includes('Python') && t[0]?.includes('Kotlin') && t[0]?.includes('PHP'),
    );
    if (!table) throw new Error('MBXP Table 6 missing');
    const langs = ['python', 'java', 'javascript', 'kotlin', 'ruby', 'php'];
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const fam = (r[0] ?? '').trim();
      const size = (r[1] ?? '').trim();
      if (!fam || !size) continue;
      const vals = langs.map((_, i) => num(r[i + 2]));
      if (vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const metrics: Record<string, number> = {};
      langs.forEach((l, i) => { metrics[l] = nums[i]; });
      const cleanFam = fam.replace(/^Ours-/, 'MBXP-');
      const modelName = cleanFam === 'OPT' && size === '13B' ? 'OPT-13B (13B)' : `${cleanFam} ${size}`;
      rows.push({
        model: modelName,
        score: r2(nums.reduce((a, b) => a + b, 0) / nums.length),
        metrics,
      });
    }
    return checked(rows, 20);
  },
};

export default board;
