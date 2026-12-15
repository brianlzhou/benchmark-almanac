// ECom-Bench tests multi-turn e-commerce customer support agents using tools and a simulated user
// inside a LangGraph ReAct harness (limited to 20 turns and 600 seconds per task). Table 2 reports
// pass^1, pass^2, and pass^3 task success rates (%) across seven language and multimodal models.
// Pass^1 appears first and serves as the headline, with pass^2 and pass^3 kept as stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.emnlp-industry.19.pdf';

const board: Leaderboard = {
  benchmark: 'ecom-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-industry.19/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.emnlp-industry.19/.',
  reference: ['LangGraph ReAct'],
  stats: {
    pass2: { name: 'Pass^2', unit: '%', better: 'higher' },
    pass3: { name: 'Pass^3', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('Table 2: Model performance comparison with pass')[0]?.split('\f').at(-1) ?? '';
    const lines = page.split('\n');
    const hi = lines.findIndex((l) => /Model\s+Pass\^1\s+Pass\^2\s+Pass\^3/.test(l));
    if (hi < 0) throw new Error('ECom-Bench Table 2 missing');
    const rows: LeaderboardRow[] = [];
    for (const rawLine of lines.slice(hi + 1)) {
      const m = rawLine.slice(0, 62).trim().match(/^([A-Za-z][A-Za-z0-9._-]+)\*?\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
      if (!m) continue;
      rows.push({
        model: m[1],
        harness: 'LangGraph ReAct',
        setting: '20 turns, 600s limit',
        score: Number(m[2]),
        metrics: { pass2: Number(m[3]), pass3: Number(m[4]) },
      });
    }
    return checked(rows, 7);
  },
};

export default board;
