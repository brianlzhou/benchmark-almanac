import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.1204.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2410.21647';

export default {
  benchmark: 'repocod',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from REPOCOD (ACL 2025, Tables 3 and 7), licensed under CC BY 4.0.',
  parts: {
    rag_bm25: { name: 'RAG-BM25', group: 'Retrieval Settings', unit: '%', better: 'higher' },
    current_file: { name: 'Current File', group: 'Retrieval Settings', unit: '%', better: 'higher' },
    pylint: { name: 'pylint', group: 'Repositories (RAG-Dense)', unit: '%', better: 'higher' },
    sympy: { name: 'sympy', group: 'Repositories (RAG-Dense)', unit: '%', better: 'higher' },
    sphinx: { name: 'sphinx', group: 'Repositories (RAG-Dense)', unit: '%', better: 'higher' },
    seaborn: { name: 'seaborn', group: 'Repositories (RAG-Dense)', unit: '%', better: 'higher' },
    flask: { name: 'flask', group: 'Repositories (RAG-Dense)', unit: '%', better: 'higher' },
    more_itertools: { name: 'more-itertools', group: 'Repositories (RAG-Dense)', unit: '%', better: 'higher' },
    scikit_learn: { name: 'scikit-learn', group: 'Repositories (RAG-Dense)', unit: '%', better: 'higher' },
    xarray: { name: 'xarray', group: 'Repositories (RAG-Dense)', unit: '%', better: 'higher' },
    datasets: { name: 'datasets', group: 'Repositories (RAG-Dense)', unit: '%', better: 'higher' },
    plotly: { name: 'plotly.py', group: 'Repositories (RAG-Dense)', unit: '%', better: 'higher' },
    astropy: { name: 'astropy', group: 'Repositories (RAG-Dense)', unit: '%', better: 'higher' },
  },
  headline:
    'Pass@1 (%) under dense retrieval (RAGDense) across all 980 repository-level Python tasks in Table 7 of the REPOCOD paper (ACL 2025), with RAG-BM25 and Current-File Pass@1 from Table 3 and all 11 per-repository RAGDense Pass@1 breakdowns from Table 7 in parts. Higher is better. Undated Claude 3.5 Sonnet, DeepSeek-V2.5, GPT-4o-mini, and GPT-4o checkpoints are guarded.',
  aliases: {
    'DeepSeekCoder-6.7B': 'deepseek-coder-6-7b',
    'DeepSeekCoder-33B': 'deepseek-coder-33b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec3 = sliceBetween(text, /Models\s+RAGBM25\s+RAGDense\s+Current-File/i, /Table 3:/i, 3000);
    const left3 = sec3
      .split(/\r?\n/)
      .map((l) => l.slice(0, 68))
      .join('\n');
    const t3Map = new Map<string, { bm25: number; curFile: number }>();
    for (const r of parsePdfRows(left3, { minNums: 3, maxNums: 3 })) {
      t3Map.set(r.label.toLowerCase(), { bm25: r.nums[0], curFile: r.nums[2] });
    }

    const sec7 = sliceBetween(text, /Setting\s+pylint\s+sympy\s+sphinx/i, /Table 7:/i, 4000);
    const rows: LeaderboardRow[] = [];
    for (const r of parsePdfRows(sec7, { minNums: 12, maxNums: 12 })) {
      const [pylint, sympy, sphinx, seaborn, flask, moreIt, sklearn, xarray, datasets, plotly, astropy, total] = r.nums;
      const t3 = t3Map.get(r.label.toLowerCase());
      const metrics: Record<string, number> = {
        pylint,
        sympy,
        sphinx,
        seaborn,
        flask,
        more_itertools: moreIt,
        scikit_learn: sklearn,
        xarray,
        datasets,
        plotly,
        astropy,
      };
      if (t3) {
        metrics.rag_bm25 = t3.bm25;
        metrics.current_file = t3.curFile;
      }
      rows.push({
        model: guardSnapshot(r.label),
        score: total,
        metrics,
      });
    }
    if (rows.length !== 10) throw new Error(`repocod: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
