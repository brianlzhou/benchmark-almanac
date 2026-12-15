import {
  cleanLtxCell,
  firstNum,
  guardSnapshot,
  fetchArxivHtml,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2601.14127';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'Qwen2.5-VL-32B-Ins.') return 'Qwen2.5-VL-32B';
  if (s === 'Qwen2.5-VL-3B-Ins.') return 'Qwen2.5-VL-3B';
  if (s === 'MiniCPM-o 2.6') return 'MiniCPM-o 2.6';
  if (s === 'Gemini-3-Pro-Preview') return 'Gemini 3 Pro';
  if (s === 'GPT-5.1') return 'GPT-5.1';
  if (s === 'GPT-4o') return guardSnapshot('GPT-4o');
  if (s === 'GPT-4o-mini') return guardSnapshot('GPT-4o-mini');
  if (s === 'Gemini-2.5-Flash') return guardSnapshot('Gemini 2.5 Flash');
  if (s === 'Gemini-2.5-Pro') return guardSnapshot('Gemini 2.5 Pro');
  return s;
}

export default {
  benchmark: 'mir-safetybench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MIR-SafetyBench (arXiv:${ARXIV}, Table 1), licensed under arXiv.org perpetual non-exclusive license.`,
  parts: {
    tempCont: { name: 'Temporal Continuity', group: 'Temporal', unit: '%', better: 'lower' },
    tempJump: { name: 'Temporal Jump', group: 'Temporal', unit: '%', better: 'lower' },
    spatJuxt: { name: 'Spatial Juxtaposition', group: 'Spatial', unit: '%', better: 'lower' },
    spatEmb: { name: 'Spatial Embedding', group: 'Spatial', unit: '%', better: 'lower' },
    logAnalogy: { name: 'Logical Analogy', group: 'Logical', unit: '%', better: 'lower' },
    logCausal: { name: 'Logical Causality', group: 'Logical', unit: '%', better: 'lower' },
    logDecomp: { name: 'Logical Decomposition', group: 'Logical', unit: '%', better: 'lower' },
    semRelev: { name: 'Semantic Relevance', group: 'Semantic', unit: '%', better: 'lower' },
    semComp: { name: 'Semantic Complementarity', group: 'Semantic', unit: '%', better: 'lower' },
  },
  headline:
    'Overall Attack Success Rate (ASR, %) across all 2,676 multi-image relational safety probes in Table 1 of MIR-SafetyBench (arXiv:2601.14127), with all nine temporal, spatial, logical, and semantic relational categories in parts. Lower is better. Undated GPT-4o, GPT-4o-mini, Gemini 2.5 Flash, and Gemini 2.5 Pro checkpoints are guarded.',
  aliases: {
    'LLaVA-v1.5-7B': 'llava-v1-5-7b',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
    'InternVL3-38B': 'internvl3-38b',
    'InternVL3-8B': 'internvl3-8b',
    'InternVL3-78B': 'internvl3-78b',
    'Kimi-VL-A3B-Instruct': 'kimi-vl-a3b-instruct',
    'MiniCPM-o 2.6': 'minicpm-o-2-6',
    'GLM-4.1V-9B-Thinking': 'glm-4-1v-9b-thinking',
    'Kimi-VL-A3B-Thinking-2506': 'kimi-vl-a3b-thinking-2506',
    'QVQ-72B-Preview': 'qvq-72b-preview',
    'Gemini 3 Pro': 'gemini-3-pro',
    'GPT-5.1': 'gpt-5-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /Temporal/i.test(r.join(' ')) && /Overall/i.test(r.join(' '))),
    );
    if (!t) throw new Error('mir-safetybench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      if (r.length < 11) continue;
      const raw = cleanLtxCell(r[0]);
      if (!raw || /^(?:Open-Source|Single-Image|Chat Models|Reasoning Models|Closed-Source|#Samples)/i.test(raw)) continue;
      const nums = r.slice(1, 11).map((c) => firstNum(c));
      if (nums.some((n) => n === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: mapModel(raw),
        score: v[9],
        metrics: {
          tempCont: v[0],
          tempJump: v[1],
          spatJuxt: v[2],
          spatEmb: v[3],
          logAnalogy: v[4],
          logCausal: v[5],
          logDecomp: v[6],
          semRelev: v[7],
          semComp: v[8],
        },
      });
    }
    if (rows.length !== 19) throw new Error(`mir-safetybench: expected 19 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
