// The source reports no overall score. The headline is the plain mean of Mean Bool and Mean MCQ accuracies (%), computed by this importer.
// Reads Table 2 (22 LLMs) and Table 6 (o1 comparison) from the ACPBench arXiv HTML paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2410.05669';
const r2 = (v: number) => Math.round(v * 100) / 100;

const parseNum = (s: string | undefined): number | undefined => {
  if (!s) return undefined;
  const cleaned = s.replace(/\\bm|\\mathbf|\\mathrm|\{\}^\{\\ast\}|\*|[{}\s]/g, '');
  const m = cleaned.match(/^-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : undefined;
};

const board: Leaderboard = {
  benchmark: 'acpbench',
  url: 'https://arxiv.org/abs/2410.05669',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'The paper reports Mean Bool and Mean MCQ accuracies separately, so this is the plain mean of both across the seven planning tasks.',
  parts: {
    meanBool: 'Mean Bool',
    meanMcq: 'Mean MCQ',
  },
  aliases: {
    'LLAMA-2 7OB': 'llama-2-70b',
    'LLAMA-3 8B': 'llama-3-8b',
    'LLAMA-3 70B': 'llama-3-70b',
    'LLAMA-3.1 8B': 'llama-3-1-8b',
    'LLAMA-3.1 70B': 'llama-3-1-70b',
    'LLAMA-3.1 405B': 'llama-3-1-405b',
    'LLAMA 405B': 'llama-3-1-405b',
    'LLAMA-c 34B': 'codellama-34b-instruct',
    'LLAMA-c 70B': 'codellama-70b-instruct',
    'Deepseek Inst. 33B': 'deepseek-coder-33b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const all = paperTables(html).map(grid);
    const t2 = all.find((t) => t.length >= 20 && t[0]?.[0] === 'Model' && t[0]?.includes('Applicability') && t[0]?.includes('Mean'));
    if (!t2) throw new Error('ACPBench Table 2 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of t2.slice(2)) {
      const model = r[0]?.trim();
      const meanBool = parseNum(r[15]);
      const meanMcq = parseNum(r[16]);
      if (!model || meanBool === undefined || meanMcq === undefined) continue;
      rows.push({
        model,
        setting: '2-shot CoT',
        score: r2((meanBool + meanMcq) / 2),
        metrics: { meanBool, meanMcq },
      });
    }
    const t6 = all.find((t) => t.length >= 10 && t.length < 20 && t[0]?.[0] === 'Model' && t[0]?.includes('Applicability') && t.some((r) => /o1/i.test(r[0] ?? '')));
    if (t6) {
      let setting = '2-shot CoT';
      for (const r of t6.slice(2)) {
        const name = r[0]?.trim() ?? '';
        if (!name) continue;
        if (r[0] === r[1]) {
          if (/0-shot/i.test(name)) setting = '0-shot';
          else if (/2-shot/i.test(name)) setting = '2-shot CoT';
          continue;
        }
        const meanBool = parseNum(r[15]);
        const meanMcq = parseNum(r[16]);
        if (meanBool === undefined || meanMcq === undefined) continue;
        // Skip duplicates already in Table 2 under 2-shot CoT
        if (setting === '2-shot CoT' && rows.some((x) => x.setting === setting && x.model.toLowerCase() === name.toLowerCase())) continue;
        rows.push({
          model: name,
          setting,
          score: r2((meanBool + meanMcq) / 2),
          metrics: { meanBool, meanMcq },
        });
      }
    }
    return checked(rows, 22);
  },
};

export default board;
