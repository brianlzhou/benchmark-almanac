import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.acl-long.346.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2504.10284';

const HARNESS_MAP: Record<string, string> = {
  'Baseline 1': 'ArXiv2Table One-Step',
  'Baseline 2': 'ArXiv2Table Per-Paper',
  'Newman et al.': 'Newman et al.',
  'Newman et al. + COT': 'Newman et al. + CoT',
  Ours: 'ArXiv2Table Iterative',
  'Ours + COT': 'ArXiv2Table Iterative + CoT',
};

function parseTokens13(raw: string): (number | null)[] {
  const toks = raw.match(/\d+\.\d+|[–—-]/g) ?? [];
  return toks.map((t) => (/^\d+\.\d+$/.test(t) ? Number(t) : null));
}

export default {
  benchmark: 'arxiv2table',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ArXiv2Table (ACL 2026, Tables 2 and 6), licensed under CC BY 4.0.',
  harnesses: 'system',
  parts: {
    paper_f1: { name: 'Paper F1 (T2)', unit: '%', better: 'higher' },
    schema_f1: { name: 'Schema F1', unit: '%', better: 'higher' },
    unary_f1: { name: 'Unary Value F1', unit: '%', better: 'higher' },
    pairwise_f1: { name: 'Pairwise Value F1', unit: '%', better: 'higher' },
  },
  headline:
    'Average T3 utilization F1 (%) across Schema, Unary Value, and Pairwise Value extraction in Tables 2 and 6 of the ArXiv2Table paper (ACL 2026). Higher is better. Full-set results across six backbones from Table 2 plus full-set GPT-5.1 rows from Table 6 are included. Undated GPT-4o, GPT-4o-mini, DeepSeek-V3, and Mistral-Large checkpoints are guarded.',
  aliases: {
    'LLaMa-3.3 (70B)': 'llama-3-3-70b-instruct',
    'GPT-o3': 'o3',
    'GPT-5.1': 'gpt-5-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec2 = sliceBetween(text, /Paper \(T2\)\s+Schema\s+Unary Value/i, /Table 2:/i, 8000);
    const rows: LeaderboardRow[] = [];

    const mapBackbone = (raw: string): string => {
      if (/^Mistral-Large/i.test(raw)) return 'Mistral Large (snapshot unspecified)';
      if (/^DeepSeek-V3/i.test(raw)) return 'DeepSeek-V3 (snapshot unspecified)';
      return guardSnapshot(raw);
    };

    const backbones = [
      'LLaMa-3.3 (70B)',
      'Mistral-Large (123B)',
      'DeepSeek-V3 (685B)',
      'GPT-4o-mini',
      'GPT-4o',
    ];
    let bbIdx = -1;

    for (const line of sec2.split(/\r?\n/)) {
      if (!line.trim() || /Backbone Model|Paper \(T2\)|^\s*R\s+P\s+F1/.test(line)) continue;
      let model = '';
      let methodKey = '';
      let vals: (number | null)[] = [];

      const single = line.match(/^\s*(GPT-o3)\s+(Ours)\s+(.+)$/);
      if (single) {
        model = single[1];
        methodKey = single[2];
        vals = parseTokens13(single[3]);
      } else {
        const m = line.match(
          /^\s*(Baseline 1|Baseline 2|Newman et al\. \+ COT|Newman et al\.|Ours \+ COT|Ours)\s+(.+)$/,
        );
        if (!m) continue;
        methodKey = m[1];
        if (methodKey === 'Baseline 1') bbIdx++;
        model = backbones[bbIdx] ?? '';
        vals = parseTokens13(m[2]);
      }

      if (!model || vals.length !== 13) continue;
      const t2f1 = vals[2];
      const schemaF1 = vals[5];
      const unaryF1 = vals[8];
      const pairF1 = vals[11];
      const avg = vals[12];
      if (schemaF1 === null || unaryF1 === null || pairF1 === null || avg === null) continue;

      const metrics: Record<string, number> = {
        schema_f1: schemaF1,
        unary_f1: unaryF1,
        pairwise_f1: pairF1,
      };
      if (t2f1 !== null) metrics.paper_f1 = t2f1;

      rows.push({
        model: mapBackbone(model),
        harness: HARNESS_MAP[methodKey] ?? methodKey,
        score: avg,
        metrics,
      });
    }

    const sec6 = sliceBetween(text, /Backbone & Method\s+Paper F1\s+Schema F1/i, /Table 6:/i, 2000);
    for (const r of parsePdfRows(sec6, { minNums: 5, maxNums: 5 })) {
      if (/50-table subset/i.test(r.label)) continue;
      const m = r.label.match(/^(GPT-5\.1)\s*\+\s*(.+)$/);
      if (!m) continue;
      const [paperF1, schemaF1, unaryF1, pairF1, avg] = r.nums;
      const rawMeth = m[2].trim();
      rows.push({
        model: m[1],
        harness: HARNESS_MAP[rawMeth] ?? rawMeth,
        score: avg,
        metrics: { paper_f1: paperF1, schema_f1: schemaF1, unary_f1: unaryF1, pairwise_f1: pairF1 },
      });
    }

    if (rows.length !== 25) throw new Error(`arxiv2table: expected 25 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
