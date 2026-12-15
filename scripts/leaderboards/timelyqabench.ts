import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.398.pdf';

const MODEL_MAP: Record<string, string> = {
  'BM25': 'BM25',
  'BGE-M3': 'BGE-M3',
  'NV-Embed-V2': 'NV-Embed-v2',
  'BGE-Gemma2': 'bge-multilingual-gemma2',
};

type DomainMetrics = { ndcg: number; map: number; recall: number; hit: number };

const board: Leaderboard = {
  benchmark: 'timelyqabench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.398/',
  feed: FEED,
  terms: 'Table 4 from the TimelyQABench Findings of EMNLP 2026 paper (2026.findings-emnlp.398, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean retrieval nDCG@10 (0 to 1) across Law, University, Company, and Terms of Service domains from Table 4, with per-domain nDCG@10 in parts and mean MAP@10, Recall@10, and Hit@10 in stats.',
  harnesses: 'system',
  parts: {
    law: { name: 'Law', group: 'Domain', unit: 'score' },
    university: { name: 'University', group: 'Domain', unit: 'score' },
    company: { name: 'Company', group: 'Domain', unit: 'score' },
    tos: { name: 'Terms of Service', group: 'Domain', unit: 'score' },
  },
  stats: {
    map10: { name: 'Mean MAP@10', unit: 'score', better: 'higher' },
    recall10: { name: 'Mean Recall@10', unit: 'score', better: 'higher' },
    hit10: { name: 'Mean Hit@10', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 4:\s*Retrieval performance on TimelyQABench/, /5\s+Experimental Results|prehensive annotations/, 3500);
    const top = new Map<string, { law: [DomainMetrics, DomainMetrics]; uni: [DomainMetrics, DomainMetrics] }>();
    const bot = new Map<string, { comp: [DomainMetrics, DomainMetrics]; tos: [DomainMetrics, DomainMetrics] }>();
    let half: 'top' | 'bot' = 'top';

    const pairRe = '(\\.\\d{3})\\/(\\.\\d{3})';
    const rowRe = new RegExp(
      `^\\s*(BM25|BGE-M3|NV-Embed-V2|BGE-Gemma2)\\s+${pairRe}\\s+${pairRe}\\s+${pairRe}\\s+${pairRe}\\s+${pairRe}\\s+${pairRe}\\s+${pairRe}\\s+${pairRe}\\s*$`,
    );

    for (const line of sec.split(/\r?\n/)) {
      if (/\bCompany\b.*\bTerms of Service\b/.test(line)) { half = 'bot'; continue; }
      const m = line.match(rowRe);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const vals = m.slice(2, 18).map(Number);
      const d1Base: DomainMetrics = { ndcg: vals[0], map: vals[2], recall: vals[4], hit: vals[6] };
      const d1Timely: DomainMetrics = { ndcg: vals[1], map: vals[3], recall: vals[5], hit: vals[7] };
      const d2Base: DomainMetrics = { ndcg: vals[8], map: vals[10], recall: vals[12], hit: vals[14] };
      const d2Timely: DomainMetrics = { ndcg: vals[9], map: vals[11], recall: vals[13], hit: vals[15] };
      if (half === 'top') top.set(raw, { law: [d1Base, d1Timely], uni: [d2Base, d2Timely] });
      else bot.set(raw, { comp: [d1Base, d1Timely], tos: [d2Base, d2Timely] });
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, t] of top) {
      const b = bot.get(raw);
      if (!b) throw new Error(`timelyqabench: missing Company/ToS row for ${raw}`);
      const model = MODEL_MAP[raw] ?? raw;
      for (const idx of [0, 1] as const) {
        const ds = [t.law[idx], t.uni[idx], b.comp[idx], b.tos[idx]];
        const mean = (k: keyof DomainMetrics) => round(ds.reduce((s, d) => s + d[k], 0) / 4, 4);
        rows.push({
          model,
          ...(idx === 1 ? { harness: 'TimelyRAG' } : {}),
          score: mean('ndcg'),
          metrics: {
            law: ds[0].ndcg,
            university: ds[1].ndcg,
            company: ds[2].ndcg,
            tos: ds[3].ndcg,
            map10: mean('map'),
            recall10: mean('recall'),
            hit10: mean('hit'),
          },
        });
      }
    }

    if (rows.length < 8) throw new Error(`timelyqabench: expected 8 rows from Table 4, got ${rows.length}`);
    return rows;
  },
};

export default board;
