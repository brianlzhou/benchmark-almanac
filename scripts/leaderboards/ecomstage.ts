import {
  cleanLtxCell,
  firstNum,
  guardSnapshot,
  fetchArxivHtml,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2601.02752';

// Footnote 2 links Qwen/Qwen3-235B-A22B; Table 3 pairs bare Qwen3 models against explicit -Instruct (2507) releases.
// Bare Qwen3-4B and Qwen3-30B-A3B without explicit HF links remain guarded alongside undated API checkpoints.
function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'GPT4o') return guardSnapshot('GPT-4o');
  if (s === 'Gemini2.5-Pro') return guardSnapshot('Gemini 2.5 Pro');
  if (s === 'Claude-3.7') return 'Claude 3.7 Sonnet';
  if (s === 'Claude Sonnet 4') return 'Claude Sonnet 4';
  if (s === 'Qwen3-4B') return 'Qwen3-4B (version unspecified)';
  if (s === 'Qwen3-4B-Instruct') return 'Qwen3-4B-Instruct-2507';
  if (s === 'Qwen3-30B-A3B') return 'Qwen3-30B-A3B (version unspecified)';
  if (s === 'Qwen3-30B-A3B-Instruct') return 'Qwen3-30B-A3B-Instruct-2507';
  if (s === 'Qwen3-235B-A22B') return 'Qwen3-235B-A22B';
  if (s === 'Qwen3-235B-A22B-Instruct') return 'Qwen3-235B-A22B-Instruct-2507';
  if (s === 'Llama3.2-3B') return 'Llama 3.2 3B';
  if (s === 'Llama3.2-11B') return 'Llama 3.2 11B';
  if (s === 'LLama3.3-70B') return 'Llama 3.3 70B';
  if (s === 'Phi-4-mini (4B)') return 'Phi-4 Mini';
  if (s === 'GLM4-9B') return 'GLM-4-9B (variant unspecified)';
  if (s === 'GLM4-32B') return 'GLM-4-32B (variant unspecified)';
  if (s === 'MiniCPM-8B') return 'MiniCPM-8B';
  if (s === 'DeepSeek-V3') return guardSnapshot('DeepSeek-V3');
  if (s === 'DeepSeek-R1') return guardSnapshot('DeepSeek-R1');
  if (s === 'GPT-OSS-120B') return 'gpt-oss-120b';
  return s;
}

export default {
  benchmark: 'ecomstage',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EcomStage (arXiv:${ARXIV}, Table 3), licensed under arXiv.org perpetual non-exclusive license.`,
  parts: {
    queryRewrite: { name: 'Query Rewrite', group: 'Perception', unit: '%', better: 'higher' },
    attitudeCls: { name: 'Attitude Classification', group: 'Perception', unit: '%', better: 'higher' },
    queryMatch: { name: 'Query Match', group: 'Perception', unit: '%', better: 'higher' },
    intentRec: { name: 'Intent Recognition', group: 'Perception', unit: '%', better: 'higher' },
    scenarioRoute: { name: 'Scenario Route', group: 'Planning', unit: '%', better: 'higher' },
    solutionDec: { name: 'Solution Decision', group: 'Action', unit: '%', better: 'higher' },
    ragQa: { name: 'RAG-QA', group: 'Action', unit: '%', better: 'higher' },
  },
  headline:
    'Overall average score (%) across all seven e-commerce customer-service stages (Perception, Planning, and Action) in Table 3 of EcomStage (arXiv:2601.02752), with per-stage scores in parts. Higher is better. Undated GPT-4o, Gemini 2.5 Pro, DeepSeek-V3, DeepSeek-R1, and variant-unspecified GLM-4 and Qwen3-4B/30B-A3B entries are guarded.',
  aliases: {
    'Claude 3.7 Sonnet': 'claude-3-7-sonnet',
    'Claude Sonnet 4': 'claude-sonnet-4',
    'Qwen2.5-1.5B-Instruct': 'qwen2-5-1-5b',
    'Qwen2.5-3B-Instruct': 'qwen2-5-3b',
    'Qwen3-1.7B': 'qwen3-1-7b',
    'Qwen3-4B-Instruct-2507': 'qwen3-4b-instruct-2507',
    'Llama 3.2 3B': 'llama-3-2-3b',
    'Phi-4 Mini': 'phi-4-mini',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Qwen3-8B': 'qwen3-8b',
    'Qwen3-14B': 'qwen3-14b',
    'Llama 3.2 11B': 'llama-3-2-11b',
    'InternVL3-8B': 'internvl3-8b',
    'InternVL3-14B': 'internvl3-14b',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Qwen3-32B': 'qwen3-32b',
    'Qwen3-30B-A3B-Instruct-2507': 'qwen3-30b-a3b-instruct-jul-2025',
    'Qwen3-235B-A22B': 'qwen3-235b-a22b',
    'Qwen3-235B-A22B-Instruct-2507': 'qwen3-235b-a22b-instruct-jul-2025',
    'Llama 3.3 70B': 'llama-3-3-70b',
    'gpt-oss-120b': 'gpt-oss-120b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /Query Rewrite/i.test(r.join(' ')) && /RAG-QA/i.test(r.join(' '))),
    );
    if (!t) throw new Error('ecomstage: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 9) continue;
      const raw = cleanLtxCell(r[0]);
      if (!raw || /^(?:Closed-source|Open-source)/i.test(raw)) continue;
      const nums = r.slice(1, 9).map((c) => firstNum(c));
      if (nums.some((n) => n === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: mapModel(raw),
        score: v[7],
        metrics: {
          queryRewrite: v[0],
          attitudeCls: v[1],
          queryMatch: v[2],
          intentRec: v[3],
          scenarioRoute: v[4],
          solutionDec: v[5],
          ragQa: v[6],
        },
      });
    }
    if (rows.length !== 33) throw new Error(`ecomstage: expected 33 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
