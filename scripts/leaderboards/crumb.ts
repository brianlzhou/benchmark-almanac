import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.07253';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^Snowflake$/i.test(s)) return 'Snowflake Arctic Embed L v2.0';
  if (/^GTE Qwen 1\.5B$/i.test(s)) return 'GTE-Qwen2-1.5B-Instruct';
  if (/^GTE Qwen 7B$/i.test(s)) return 'GTE-Qwen2-7B-Instruct';
  return s;
}

const DATASET_KEY: Record<string, string> = {
  'Tip-of-the-tongue': 'tipOfTongue',
  StackExchange: 'stackExchange',
  'Paper Retrieval': 'paperRetrieval',
  SetOps: 'setOps',
  'Clinical Trial': 'clinicalTrial',
  'Legal QA': 'legalQa',
  'Theorem Retrieval': 'theoremRetrieval',
  'Code Retrieval': 'codeRetrieval',
};

export default {
  benchmark: 'crumb',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CRUMB (arXiv:${ARXIV}, Table 6), licensed under CC BY-SA 4.0.`,
  notModels: /^BM25$/i,
  parts: {
    tipOfTongue: { name: 'Tip-of-the-tongue', group: 'Retrieval Tasks (nDCG@10)', unit: 'score', better: 'higher' },
    stackExchange: { name: 'StackExchange', group: 'Retrieval Tasks (nDCG@10)', unit: 'score', better: 'higher' },
    paperRetrieval: { name: 'Paper Retrieval', group: 'Retrieval Tasks (nDCG@10)', unit: 'score', better: 'higher' },
    setOps: { name: 'SetOps', group: 'Retrieval Tasks (nDCG@10)', unit: 'score', better: 'higher' },
    clinicalTrial: { name: 'Clinical Trial', group: 'Retrieval Tasks (nDCG@10)', unit: 'score', better: 'higher' },
    legalQa: { name: 'Legal QA', group: 'Retrieval Tasks (nDCG@10)', unit: 'score', better: 'higher' },
    theoremRetrieval: { name: 'Theorem Retrieval', group: 'Retrieval Tasks (nDCG@10)', unit: 'score', better: 'higher' },
    codeRetrieval: { name: 'Code Retrieval', group: 'Retrieval Tasks (nDCG@10)', unit: 'score', better: 'higher' },
  },
  stats: {
    avgR100: { name: 'Average Recall@100', unit: 'score', better: 'higher' },
    avgR1000: { name: 'Average Recall@1000', unit: 'score', better: 'higher' },
  },
  headline:
    'Average nDCG@10 across all eight complex retrieval tasks on the primary chunked-document (passage) version of CRUMB from Table 6 (arXiv:2509.07253), excluding the lexical BM25 baseline. Per-task nDCG@10 scores are in parts and average R@100 and R@1000 are in stats. Sec. 4.2.1 specifies Snowflake Arctic Embed L v2.0, GTE Qwen2 1.5B Instruct, and GTE Qwen2 7B Instruct.',
  aliases: {
    'Snowflake Arctic Embed L v2.0': 'snowflake-arctic-embed-l-v2-0',
    'GTE-Qwen2-1.5B-Instruct': 'gte-qwen2-1-5b-instruct',
    'GTE-Qwen2-7B-Instruct': 'gte-qwen2-7b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 6\b/i.test(tbl.caption) && /chunked document \(passage\)/i.test(tbl.caption),
    );
    if (!t) throw new Error('crumb: Table 6 not found');

    const headers = t.rows[0].slice(1).map(cleanLtxCell);
    const acc = headers.map((h) => ({
      raw: h,
      score: undefined as number | undefined,
      metrics: {} as Record<string, number>,
    }));

    let currentSection = '';
    for (const r of t.rows.slice(1)) {
      const label = cleanLtxCell(r[0]);
      if (!label) continue;
      if (r.slice(1).every((c) => !cleanLtxCell(c))) {
        currentSection = label;
        continue;
      }
      if (currentSection === 'Average') {
        for (let i = 0; i < acc.length; i++) {
          const val = firstNum(r[i + 1]);
          if (val === undefined) continue;
          if (/^nDCG@10$/i.test(label)) acc[i].score = val;
          else if (/^R@100$/i.test(label)) acc[i].metrics.avgR100 = val;
          else if (/^R@1000$/i.test(label)) acc[i].metrics.avgR1000 = val;
        }
      } else {
        const key = DATASET_KEY[currentSection];
        if (key && /^nDCG@10$/i.test(label)) {
          for (let i = 0; i < acc.length; i++) {
            const val = firstNum(r[i + 1]);
            if (val !== undefined) acc[i].metrics[key] = val;
          }
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const item of acc) {
      if (/^BM25$/i.test(item.raw) || item.score === undefined) continue;
      rows.push({
        model: mapModel(item.raw),
        score: item.score,
        metrics: item.metrics,
      });
    }
    if (rows.length !== 8) throw new Error(`crumb: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
