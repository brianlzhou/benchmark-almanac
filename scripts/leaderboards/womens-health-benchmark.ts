import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, guardSnapshot, round } from '../lib/boards/np-ax7-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';

const ARXIV = '2512.17028';

const MODEL_MAP: Record<string, string> = {
  'GPT-5': 'GPT-5',
  'Gemini 3 Pro Preview': 'Gemini 3 Pro Preview',
  'Gemini 2.5 Pro': 'Gemini 2.5 Pro (May 2025)',
  'OpenAI o3': 'o3',
  'GPT-5.1': 'GPT-5.1',
  'Grok 4': 'Grok 4',
  'Gemini 2.5 Flash': 'Gemini 2.5 Flash (May 2025)',
  'OpenAI o3 Mini': 'o3-mini',
  'Claude 4.0 Sonnet': 'Claude Sonnet 4',
  'Mistral Large': 'Mistral-Large-Latest (snapshot unspecified)',
  'Claude 4.0 Opus': 'Claude Opus 4',
  'GPT-4o Mini': 'gpt-4o-mini-2024-07-18',
  'Ministral-8B': 'Ministral-8B (snapshot unspecified)',
};

function parseFailureCell(raw: string | undefined): { wrong: number; total: number; approvalPct: number } | undefined {
  if (!raw) return undefined;
  const fm = raw.match(/\((\d+)\s*\/\s*(\d+)\)/);
  if (!fm) return undefined;
  const wrong = Number(fm[1]);
  const total = Number(fm[2]);
  if (!Number.isFinite(wrong) || !Number.isFinite(total) || total <= 0) return undefined;
  return { wrong, total, approvalPct: round(((total - wrong) / total) * 100, 1) };
}

export default {
  benchmark: 'womens-health-benchmark',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Women's Health Benchmark (arXiv:${ARXIV}) HTML Tables 1 and 2, licensed under CC BY 4.0.`,
  headline: 'Women\'s Health Benchmark overall clinical approval rate (%) across all 96 validated cases computed from exact per-query-type failure counts in Table 2 (matching Figure 3), with query-type approval rates in parts and overall failure rate in stats.',
  parts: {
    patientQuery: { name: 'Patient Query', group: 'Query Type' },
    clinicianQuery: { name: 'Clinician Query', group: 'Query Type' },
    evidencePolicy: { name: 'Evidence/Policy Query', group: 'Query Type' },
  },
  stats: {
    failureRate: { name: 'Overall Failure Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    let t2: string[][] | undefined;
    for (const m of html.matchAll(/<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi)) {
      const cap = m[1].match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1] ?? '';
      if (!/Table 2\b/i.test(cap) || !/Failure rates by model and query type/i.test(cap)) continue;
      const ts = inlinePaperTables(m[1]).filter((x) => x.length >= 10);
      if (ts.length) {
        t2 = ts[0];
        break;
      }
    }
    if (!t2) throw new Error('womens-health-benchmark: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t2.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      const pq = parseFailureCell(r[1]);
      const cq = parseFailureCell(r[2]);
      const ep = parseFailureCell(r[3]);
      if (!pq || !cq || !ep) continue;
      const total = pq.total + cq.total + ep.total;
      const wrong = pq.wrong + cq.wrong + ep.wrong;
      const approval = round(((total - wrong) / total) * 100, 1);
      const failure = round((wrong / total) * 100, 1);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: approval,
        metrics: {
          patientQuery: pq.approvalPct,
          clinicianQuery: cq.approvalPct,
          evidencePolicy: ep.approvalPct,
          failureRate: failure,
        },
      });
    }
    if (rows.length < 13) throw new Error(`womens-health-benchmark: expected >=13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
