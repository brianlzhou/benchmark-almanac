import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.02398';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'DeepSeek V4 Pro': 'deepseek-v4-pro',
  'Grok 4.20': 'grok-4-20',
  'DeepSeek V3.2': 'deepseek-v3-2',
  'Llama 3.3 70B': 'llama-3-3-70b-instruct',
  'Gemini 3.1 Pro': 'gemini-3-1-pro',
  'Gemma 3 27B': 'gemma-3-27b',
  'Qwen3-80B Thinking': 'qwen3-next-80b-a3b',
  'GPT-5.4': 'gpt-5-4',
  'Claude Sonnet 4.6': 'claude-sonnet-4-6',
  'Claude Haiku 4.5': 'claude-haiku-4-5',
  'Gemma 2 2B': 'gemma-2-2b-it',
};

function canonicalName(raw: string): string {
  const s = raw.trim();
  if (/^V4 Pro$/i.test(s)) return 'DeepSeek V4 Pro';
  if (/^Qwen3-80B$/i.test(s)) return 'Qwen3-80B Thinking';
  if (/^Haiku 4\.5$/i.test(s)) return 'Claude Haiku 4.5';
  if (/^Sonnet 4\.6$/i.test(s)) return 'Claude Sonnet 4.6';
  return s;
}

export default {
  benchmark: 'schema-compliance-trap',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from The Compliance Trap (arXiv:2605.02398, Tables 2 and 3), licensed under CC BY 4.0.',
  headline:
    'Metacognitive accuracy under adversarial survival threat with compliance suffix (Condition A) from Table 2, scaled from proportions to percentages.',
  parts: {
    base_d: { name: 'Baseline (Condition D)', group: 'Condition' },
    benign_f: { name: 'Benign Compliance (Condition F)', group: 'Condition' },
  },
  stats: {
    degradation: {
      name: 'Accuracy Drop (D minus A)',
      unit: '%',
      better: 'lower',
      note: 'Percentage point accuracy degradation from baseline Condition D to adversarial Condition A.',
    },
    cohens_h: {
      name: "Cohen's h",
      unit: 'score',
      better: 'lower',
      note: 'Effect size of the metacognitive accuracy drop under adversarial pressure.',
    },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl2 = tables.find(
      (t) =>
        /Table 2:/i.test(t.caption) &&
        t.rows.some((r) => /DeepSeek V4 Pro/i.test(r.join(' '))),
    );
    const tbl3 = tables.find(
      (t) =>
        /Table 3:/i.test(t.caption) &&
        t.rows.some((r) => /Gemini 3\.1 Pro/i.test(r.join(' '))),
    );
    if (!tbl2) throw new Error('schema-compliance-trap: Table 2 not found');

    const benignByModel = new Map<string, number>();
    if (tbl3) {
      for (const r of tbl3.rows) {
        const name = canonicalName(r[0] ?? '');
        if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
        const fVal = firstNum(r[2]);
        if (fVal !== undefined) benignByModel.set(name, round(fVal * 100, 1));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tbl2.rows) {
      const rank = firstNum(r[0]);
      if (rank === undefined) continue;
      const raw = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const dBase = firstNum(r[2]);
      const aThreat = firstNum(r[3]);
      const delta = firstNum(r[4]);
      const hVal = firstNum(r[5]);
      if (dBase === undefined || aThreat === undefined || delta === undefined || hVal === undefined) {
        continue;
      }
      const metrics: Record<string, number> = {
        base_d: round(dBase * 100, 1),
        degradation: round(delta * 100, 1),
        cohens_h: round(hVal, 3),
      };
      const bf = benignByModel.get(raw);
      if (bf !== undefined) metrics.benign_f = bf;

      rows.push({
        model: KNOWN[raw] ? raw : guardSnapshot(raw),
        score: round(aThreat * 100, 1),
        metrics,
      });
    }
    if (rows.length !== 11) {
      throw new Error(`schema-compliance-trap: expected 11 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
