import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxSpanTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.08363';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'bge-m3': 'bge-m3',
  'Qwen3-Embedding-0.6B': 'qwen3-embedding-0-6b',
  'Qwen3-Embedding-4B': 'qwen3-embedding-4b',
  'Qwen3-Embedding-8B': 'qwen3-embedding-8b',
  'NV-Embed-v2': 'nv-embed-v2',
};

export default {
  benchmark: 'posir',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from PosIR (arXiv:2601.08363, Tables 2, 3, and 12), licensed under CC BY 4.0.',
  parts: {
    q1_512: { name: 'Q1 (512 tokens)', group: 'Context Length', unit: 'score', better: 'higher' },
    q2_1024: { name: 'Q2 (1024 tokens)', group: 'Context Length', unit: 'score', better: 'higher' },
    q3_1536: { name: 'Q3 (1536 tokens)', group: 'Context Length', unit: 'score', better: 'higher' },
    q4_2048: { name: 'Q4 (2048 tokens)', group: 'Context Length', unit: 'score', better: 'higher' },
    cross_lingual: { name: 'Cross-lingual nDCG@10', group: 'Setting', unit: 'score', better: 'higher' },
  },
  stats: {
    psi_q1: { name: 'PSI at Q1 (512)', unit: 'score', better: 'lower' },
    psi_q2: { name: 'PSI at Q2 (1024)', unit: 'score', better: 'lower' },
    psi_q3: { name: 'PSI at Q3 (1536)', unit: 'score', better: 'lower' },
    psi_q4: { name: 'PSI at Q4 (2048)', unit: 'score', better: 'lower' },
  },
  headline:
    'Overall multilingual retrieval nDCG@10 (0 to 100 scale, domain-weighted and macro-averaged across ten languages) on PosIR from Tables 2 and 3 of arXiv:2601.08363, paired with Position Sensitivity Index (PSI, lower is better). Higher nDCG@10 is better.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxSpanTables(html);
    const t2 = tables.find(
      (t) =>
        /Table 2:\s*nDCG@10/i.test(t.caption) &&
        t.rows.some((r) => /Qwen3-Embedding-8B/i.test(r[0] ?? '')),
    );
    const t3 = tables.find(
      (t) =>
        /Table 3:\s*Position Sensitivity Index/i.test(t.caption) &&
        t.rows.some((r) => /Multilingual Retrieval/i.test(r[0] ?? '')),
    );
    if (!t2 || !t3) throw new Error('posir: Span Tables 2 or 3 not found');

    const psiMulti = new Map<string, [number, number, number, number]>();
    const crossNdcg = new Map<string, number>();
    let section = '';
    for (const r of t3.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      if (/^Multilingual Retrieval$/i.test(raw)) {
        section = 'multi';
        continue;
      }
      if (/^Cross-lingual Retrieval$/i.test(raw)) {
        section = 'cross';
        continue;
      }
      // Model | Dimension | Attention | Pooling | nDCG@10 | Q1 PSI | Q2 PSI | Q3 PSI | Q4 PSI
      const ndcg = firstNum(r[4]);
      const p1 = firstNum(r[5]);
      const p2 = firstNum(r[6]);
      const p3 = firstNum(r[7]);
      const p4 = firstNum(r[8]);
      if (section === 'multi' && p1 !== undefined && p2 !== undefined && p3 !== undefined && p4 !== undefined) {
        psiMulti.set(raw, [p1, p2, p3, p4]);
      } else if (section === 'cross' && ndcg !== undefined) {
        crossNdcg.set(raw, ndcg);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(Model|Spearman|\()/i.test(raw) || isRefRow(raw)) continue;
      // Model | MMTEB | PosIR | Q1(512) | Q2(1024) | Q3(1536) | Q4(2048)
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 6) continue;
      const [, posir, q1, q2, q3, q4] = nums;
      const metrics: Record<string, number> = {
        q1_512: q1,
        q2_1024: q2,
        q3_1536: q3,
        q4_2048: q4,
      };
      const cl = crossNdcg.get(raw);
      if (cl !== undefined) metrics.cross_lingual = cl;
      const psi = psiMulti.get(raw);
      if (psi) {
        metrics.psi_q1 = psi[0];
        metrics.psi_q2 = psi[1];
        metrics.psi_q3 = psi[2];
        metrics.psi_q4 = psi[3];
      }
      rows.push({
        model: raw,
        score: posir,
        metrics,
      });
    }
    if (rows.length !== 10) {
      throw new Error(`posir: expected 10 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
