import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.726.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2503.08046';

const T2_ROW_RE =
  /^\s*([A-Za-z0-9.\-_]+)\s+((?:\d+(?:\.\d+)?\s+){9}\d+(?:\.\d+)?)\s+↓(-?\d+(?:\.\d+)?)\s*$/;

function canonicalModel(raw: string): string {
  const s = raw.trim();
  if (/^followIR$/i.test(s)) return 'FollowIR-7B';
  return guardSnapshot(s);
}

export default {
  benchmark: 'multiconir',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from MultiConIR (ACL Anthology 2025.findings-emnlp.726, Tables 2, 3, and 4), licensed under CC BY 4.0.',
  headline:
    'Unweighted mean Task 1 Win Rate (0 to 100 scale, higher is better) across Query1 to Query10 condition counts from Table 2, with per-condition-count Win Rates in parts and Win Rate Decline plus Table 3 Task 3 format-shift Flip Rates (%) in stats. Undated GPT-4o is guarded.',
  aliases: {
    'jina-embeddings-v3': 'jina-embeddings-v3',
    'NV-Embed-v2': 'nv-embed-v2',
    'gte-Qwen2-7B-instruct': 'gte-qwen2-7b-instruct',
    'gte-Qwen2-1.5B-instruct': 'gte-qwen2-1-5b-instruct',
    'e5-mistral-7b-instruct': 'e5-mistral-7b-instruct',
    'GritLM-7B': 'gritlm-7b',
    'bge-reranker-v2-m3': 'bge-reranker-v2-m3',
    'bge-reranker-v2-gemma': 'bge-reranker-v2-gemma',
  },
  parts: {
    query1: { name: '1 Condition (Query1)', group: 'Condition Count', unit: 'score' },
    query2: { name: '2 Conditions (Query2)', group: 'Condition Count', unit: 'score' },
    query3: { name: '3 Conditions (Query3)', group: 'Condition Count', unit: 'score' },
    query4: { name: '4 Conditions (Query4)', group: 'Condition Count', unit: 'score' },
    query5: { name: '5 Conditions (Query5)', group: 'Condition Count', unit: 'score' },
    query6: { name: '6 Conditions (Query6)', group: 'Condition Count', unit: 'score' },
    query7: { name: '7 Conditions (Query7)', group: 'Condition Count', unit: 'score' },
    query8: { name: '8 Conditions (Query8)', group: 'Condition Count', unit: 'score' },
    query9: { name: '9 Conditions (Query9)', group: 'Condition Count', unit: 'score' },
    query10: { name: '10 Conditions (Query10)', group: 'Condition Count', unit: 'score' },
  },
  stats: {
    decline: {
      name: 'Complexity Decline (Q1 to Q10)',
      unit: 'score',
      better: 'lower',
      note: 'Drop in Win Rate from 1-condition queries to 10-condition queries (Table 2).',
    },
    flipRateAvg: {
      name: 'Format Shift Flip Rate (Avg)',
      unit: '%',
      better: 'lower',
      note: 'Average Task 3 win-rate reversal percentage when switching from instruction-style to descriptive queries (Table 3).',
    },
    flipPeople: { name: 'Flip Rate People', unit: '%', better: 'lower' },
    flipBooks: { name: 'Flip Rate Books', unit: '%', better: 'lower' },
    flipMovies: { name: 'Flip Rate Movies', unit: '%', better: 'lower' },
    flipMedical: { name: 'Flip Rate Medical', unit: '%', better: 'lower' },
    flipLegal: { name: 'Flip Rate Legal', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);

    // Table 2: Query1..Query10 + ↓Decline
    const sec2 = sliceBetween(
      text,
      /Model\s+Query1\s+Query2\s+Query3/i,
      /Table 2:\s*Impact of increasing condition quantity/i,
      5000,
    );
    const t2: { model: string; qs: number[]; decline: number }[] = [];
    for (const line of sec2.split(/\r?\n/)) {
      const m = line.match(T2_ROW_RE);
      if (!m) continue;
      const qs = m[2].trim().split(/\s+/).map(Number);
      if (qs.length !== 10) continue;
      t2.push({
        model: canonicalModel(m[1]),
        qs,
        decline: Number(m[3]),
      });
    }

    // Table 3: left side of page (People, Books, Movies, Medical, Legal, Avg)
    const sec3 = sliceBetween(
      text,
      /Model\s+People\s+Books\s+Movies\s+Medical\s+Legal\s+Avg\./i,
      /Table 3:\s*Flip Rate for query format shift/i,
      5000,
    );
    const t3 = parsePdfRows(sec3, { minNums: 6, maxNums: 6, maxLineWidth: 85 });
    const flipByModel = new Map(t3.map((r) => [canonicalModel(r.label), r.nums]));

    if (t2.length !== 15) {
      throw new Error(`multiconir: expected 15 rows in Table 2, got ${t2.length}`);
    }

    return t2.map((r) => {
      const meanWin = round(r.qs.reduce((a, b) => a + b, 0) / r.qs.length, 2);
      const metrics: Record<string, number> = {
        query1: r.qs[0],
        query2: r.qs[1],
        query3: r.qs[2],
        query4: r.qs[3],
        query5: r.qs[4],
        query6: r.qs[5],
        query7: r.qs[6],
        query8: r.qs[7],
        query9: r.qs[8],
        query10: r.qs[9],
        decline: r.decline,
      };
      const fl = flipByModel.get(r.model);
      if (fl && fl.length === 6) {
        metrics.flipPeople = fl[0];
        metrics.flipBooks = fl[1];
        metrics.flipMovies = fl[2];
        metrics.flipMedical = fl[3];
        metrics.flipLegal = fl[4];
        metrics.flipRateAvg = fl[5];
      }
      return {
        model: r.model,
        score: meanWin,
        metrics,
      };
    });
  },
} satisfies Leaderboard;
