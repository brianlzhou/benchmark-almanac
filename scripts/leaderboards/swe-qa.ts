import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/pb2-grad-ax-tables.ts';

const ARXIV = '2509.14635';

// Exact checkpoints from Section 3.1 & References:
// - Moonshot-AI (2025): kimi-k2-0905-preview
// - OpenAI (2025): gpt-5.1-2025-11-13
// - Google-AI (2025): undated Gemini-2.5-Pro docs -> guarded via guardSnapshot
const MODEL_MAP: Record<string, string> = {
  'Qwen3-Coder-30B-A3B-Instruct': 'Qwen3-Coder-30B-A3B-Instruct',
  'Qwen3-Coder-480B-A35B-Instruct': 'Qwen3-Coder-480B-A35B-Instruct',
  'Kimi K2': 'Kimi K2-Instruct-0905',
  'GLM-4.6': 'GLM-4.6',
  'Gemini 2.5 Pro': 'Gemini 2.5 Pro',
  'GPT-5.1': 'GPT-5.1',
};

const HARNESS_MAP: Record<string, string> = {
  '+ Function Chunking RAG': 'Function Chunking RAG',
  '+ Sliding Window RAG': 'Sliding Window RAG',
  '+ SWE-agent': 'SWE-agent',
  '+ OpenHands': 'OpenHands',
};

const METHOD_KEY_TO_HARNESS: Record<string, string | undefined> = {
  Direct: undefined,
  'Function Chunking RAG': 'Function Chunking RAG',
  'Sliding Window RAG': 'Sliding Window RAG',
  'SWE-agent': 'SWE-agent',
  OpenHands: 'OpenHands',
};

function normHeaderModel(raw: string): string {
  return raw.replace(/-\s+/g, '-').replace(/\s+/g, ' ').trim();
}

function parseTokenPair(cell: string | undefined): { input: number; output: number } | undefined {
  if (!cell) return undefined;
  const parts = cell.split('/');
  if (parts.length !== 2) return undefined;
  const input = firstNum(parts[0]);
  const output = firstNum(parts[1]);
  if (input === undefined || output === undefined) return undefined;
  return { input: Math.round(input), output: Math.round(output) };
}

export default {
  benchmark: 'swe-qa',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SWE-QA (arXiv:${ARXIV}, Tables 3, 4, 5, and 8), licensed under CC BY 4.0.`,
  headline: 'Overall LLM-as-a-Judge score (0 to 100, sum of five 20-point rubric dimensions) across 720 repository-level code QA questions from Table 3, with rubric dimensions and input tokens in stats and OpenHands question-type and repository splits from Tables 4 and 5 in parts.',
  harnesses: 'system',
  parts: {
    what: { name: 'What', group: 'Question Type' },
    why: { name: 'Why', group: 'Question Type' },
    where: { name: 'Where', group: 'Question Type' },
    how: { name: 'How', group: 'Question Type' },
    sweBench: { name: 'From SWE-Bench', group: 'Repository Split' },
    sweBenchLive: { name: 'From SWE-Bench-Live', group: 'Repository Split' },
  },
  stats: {
    correctness: { name: 'Correctness', unit: 'score', better: 'higher', note: 'LLM-judge correctness score (0 to 20) from Table 3.' },
    completeness: { name: 'Completeness', unit: 'score', better: 'higher', note: 'LLM-judge completeness score (0 to 20) from Table 3.' },
    relevance: { name: 'Relevance', unit: 'score', better: 'higher', note: 'LLM-judge relevance score (0 to 20) from Table 3.' },
    clarity: { name: 'Clarity', unit: 'score', better: 'higher', note: 'LLM-judge clarity score (0 to 20) from Table 3.' },
    reasoning: { name: 'Reasoning', unit: 'score', better: 'higher', note: 'LLM-judge reasoning score (0 to 20) from Table 3.' },
    inputTokens: { name: 'Average Input Tokens', unit: 'tokens', better: 'lower', note: 'Average input tokens per question from Table 8.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t3 = tables.find((t) => /Table 3:/i.test(t.caption) && /Comparative performance/i.test(t.caption));
    const t4 = tables.find((t) => /Table 4:/i.test(t.caption) && /question types/i.test(t.caption));
    const t5 = tables.find((t) => /Table 5:/i.test(t.caption) && /repositories/i.test(t.caption));
    const t8 = tables.find((t) => /Table 8:/i.test(t.caption) && /Token Usage/i.test(t.caption));
    if (!t3) throw new Error('swe-qa: Table 3 not found');

    // Parse OpenHands question-type splits from Table 4
    const ohParts = new Map<string, Record<string, number>>();
    if (t4 && t4.rows.length > 1) {
      const hdr = t4.rows[0].map(normHeaderModel);
      const qMap: Record<string, string> = { What: 'what', Why: 'why', Where: 'where', How: 'how' };
      for (const r of t4.rows.slice(1)) {
        const key = qMap[(r[0] ?? '').trim()];
        if (!key) continue;
        for (let ci = 1; ci < hdr.length; ci++) {
          const m = hdr[ci];
          if (!m || /^Average$/i.test(m)) continue;
          const v = firstNum(r[ci]);
          if (v === undefined) continue;
          const rec = ohParts.get(m) ?? {};
          rec[key] = round(v, 2);
          ohParts.set(m, rec);
        }
      }
    }

    // Parse OpenHands repository splits from Table 5
    if (t5 && t5.rows.length > 1) {
      const hdr = t5.rows[0].map(normHeaderModel);
      const rMap: Record<string, string> = {
        'From SWE-Bench': 'sweBench',
        'From SWE-Bench-Live': 'sweBenchLive',
      };
      for (const r of t5.rows.slice(1)) {
        const key = rMap[(r[0] ?? '').trim()];
        if (!key) continue;
        for (let ci = 1; ci < hdr.length; ci++) {
          const m = hdr[ci];
          if (!m || /^Average$/i.test(m)) continue;
          const v = firstNum(r[ci]);
          if (v === undefined) continue;
          const rec = ohParts.get(m) ?? {};
          rec[key] = round(v, 2);
          ohParts.set(m, rec);
        }
      }
    }

    // Parse Token Usage (Input/Output) from Table 8 keyed by `${rawModel}\0${harness ?? ''}`
    const tokMap = new Map<string, { input: number; output: number }>();
    if (t8 && t8.rows.length > 1) {
      const hdr = t8.rows[0].map(normHeaderModel);
      for (const r of t8.rows.slice(1)) {
        const method = (r[0] ?? '').trim();
        if (!(method in METHOD_KEY_TO_HARNESS)) continue;
        const harness = METHOD_KEY_TO_HARNESS[method];
        for (let ci = 1; ci < hdr.length; ci++) {
          const m = hdr[ci];
          if (!m || /^Average$/i.test(m)) continue;
          const pair = parseTokenPair(r[ci]);
          if (pair) tokMap.set(`${m}\0${harness ?? ''}`, pair);
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    let currentModel: string | undefined;

    for (const r of t3.rows.slice(2)) {
      const label = (r[0] ?? '').trim();
      if (!label || /^(?:Commercial Tools|Open-Source Frameworks)$/i.test(label)) continue;

      const corr = firstNum(r[1]);
      const comp = firstNum(r[2]);
      const rel = firstNum(r[3]);
      const clar = firstNum(r[4]);
      const reas = firstNum(r[5]);
      const overall = firstNum(r[6]);
      if (overall === undefined) continue;

      let rawModel: string;
      let harness: string | undefined;

      if (label in HARNESS_MAP) {
        if (!currentModel) continue;
        rawModel = currentModel;
        harness = HARNESS_MAP[label];
      } else {
        rawModel = label;
        currentModel = label;
      }

      const mapped = MODEL_MAP[rawModel] ?? rawModel;
      const metrics: Record<string, number> = {};
      if (corr !== undefined) metrics.correctness = round(corr, 2);
      if (comp !== undefined) metrics.completeness = round(comp, 2);
      if (rel !== undefined) metrics.relevance = round(rel, 2);
      if (clar !== undefined) metrics.clarity = round(clar, 2);
      if (reas !== undefined) metrics.reasoning = round(reas, 2);

      if (harness === 'OpenHands') {
        const extra = ohParts.get(rawModel);
        if (extra) Object.assign(metrics, extra);
      }

      const tok = tokMap.get(`${rawModel}\0${harness ?? ''}`);
      if (tok) metrics.inputTokens = tok.input;

      const row: LeaderboardRow = {
        model: guardSnapshot(mapped),
        score: round(overall, 2),
        metrics,
      };
      if (harness) row.harness = harness;
      if (tok) row.tokens = tok.output;
      rows.push(row);
    }

    if (rows.length !== 32) throw new Error(`swe-qa: expected 32 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
