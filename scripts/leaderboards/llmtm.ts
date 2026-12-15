import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseAllHtmlTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2512.22266';

function mapModel(raw: string): string | null {
  const s = cleanLtxCell(raw);
  if (/-(?:One-shot|Zero-shot)/i.test(s)) return null;
  if (/^DeepSeek-(?:R1-Distill-)?Qwen-7B$/i.test(s)) return 'DeepSeek-R1-Distill-Qwen-7B';
  if (/^DeepSeek-(?:R1-Distill-)?Qwen-14B$/i.test(s)) return 'DeepSeek-R1-Distill-Qwen-14B';
  if (/^DeepSeek-(?:R1-Distill-)?Qwen-32B$/i.test(s)) return 'DeepSeek-R1-Distill-Qwen-32B';
  if (/^Qwen2\.5-32B(?:-Instruct)?$/i.test(s)) return 'Qwen2.5-32B-Instruct';
  if (/^GPT-4o-mini$/i.test(s)) return guardSnapshot('GPT-4o-mini');
  if (/^DeepSeek-R1$/i.test(s)) return guardSnapshot('DeepSeek-R1');
  return s;
}

function rowAvg(cells: string[]): number | undefined {
  const nums = cells.map(firstNum).filter((x): x is number => x !== undefined);
  if (nums.length === 0) return undefined;
  return round(nums.reduce((a, b) => a + b, 0) / nums.length, 2);
}

export default {
  benchmark: 'llmtm',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LLMTM (arXiv:${ARXIV}, Tables 4 to 7), licensed under arXiv.org perpetual non-exclusive license.`,
  parts: {
    motifCls: { name: 'Motif Classification', group: 'Level 1 Tasks', unit: '%', better: 'higher' },
    motifDet: { name: 'Motif Detection', group: 'Level 1 Tasks', unit: '%', better: 'higher' },
    motifCon: { name: 'Motif Construction', group: 'Level 1 Tasks', unit: '%', better: 'higher' },
    level2Avg: { name: 'Level 2 Multi-Motif Avg', group: 'Level 2 Tasks', unit: '%', better: 'higher' },
  },
  headline:
    'Unweighted mean zero-shot accuracy (%) across the four LLMTM temporal-motif evaluation suites (Motif Classification, Motif Detection, Motif Construction, and Level-2 Multi-Motif tasks) from Tables 4 to 7 of arXiv:2512.22266, with per-suite accuracy in parts. Higher is better. Prompting ablations on DeepSeek-Qwen-7B are excluded, and undated GPT-4o-mini and DeepSeek-R1 are guarded.',
  aliases: {
    'DeepSeek-R1-Distill-Qwen-7B': 'deepseek-r1-distill-qwen-7b',
    'DeepSeek-R1-Distill-Qwen-14B': 'deepseek-r1-distill-qwen-14b',
    'DeepSeek-R1-Distill-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'QwQ-32B': 'qwq-32b',
    o3: 'o3',
  },
  stats: {
    multiDetectTokens: { name: 'Multi Detect average token consumption', unit: 'tokens' },
    motifOccurTokens: { name: 'Motif Occur average token consumption', unit: 'tokens' },
    multiCountTokens: { name: 'Multi Count average token consumption', unit: 'tokens' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);

    const tCls = tables.find((t) => /^Motif Classification$/i.test(cleanLtxCell(t.rows[0]?.[0] ?? '')) && t.rows.length >= 10);
    const tDet = tables.find((t) => /^Motif Detection$/i.test(cleanLtxCell(t.rows[0]?.[0] ?? '')) && t.rows.length >= 10);
    const tCon = tables.find((t) => /^Motif Construction$/i.test(cleanLtxCell(t.rows[0]?.[0] ?? '')) && t.rows.length >= 10);
    const tL2 = tables.find((t) => /Multi Detect/i.test(t.rows[0]?.join(' ') ?? '') && /Multi Count/i.test(t.rows[0]?.join(' ') ?? ''));
    if (!tCls || !tDet || !tCon || !tL2) throw new Error('llmtm: missing one of Tables 4-7');

    const byModel = new Map<string, { cls?: number; det?: number; con?: number; l2?: number }>();
    const load = (tbl: typeof tCls, key: 'cls' | 'det' | 'con' | 'l2') => {
      for (const r of tbl.rows.slice(1)) {
        const model = mapModel(r[0] ?? '');
        if (!model) continue;
        const v = rowAvg(r.slice(1));
        if (v === undefined) continue;
        const rec = byModel.get(model) ?? {};
        rec[key] = v;
        byModel.set(model, rec);
      }
    };
    load(tCls, 'cls');
    load(tDet, 'det');
    load(tCon, 'con');
    load(tL2, 'l2');

    // The direct GPT-4o-mini column repeats the three Level 2 results. Do not use the agent column.
    const tokenTable = tables.find((t) => t.rows[0]?.join('|') === 'Tasks|Agent||GPT-4o-mini|' &&
      t.rows[1]?.[4] === 'Avg. Tokens');
    const baseline = tL2.rows.find((r) => r[0] === 'GPT-4o-mini');
    const extra: Record<string, number> = {};
    if (tokenTable && baseline) {
      for (const [task, key] of [['Multi Detect', 'multiDetectTokens'], ['Motif Occur', 'motifOccurTokens'], ['Multi Count', 'multiCountTokens']]) {
        const r = tokenTable.rows.find((row) => row[0] === task);
        const c = tL2.rows[0].indexOf(task);
        if (r && c > 0 && r[3] === baseline[c] && /^\d+(?:\.\d+)?$/.test(r[4])) extra[key] = Number(r[4]);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (rec.cls === undefined || rec.det === undefined || rec.con === undefined || rec.l2 === undefined) continue;
      rows.push({
        model,
        score: round((rec.cls + rec.det + rec.con + rec.l2) / 4, 2),
        metrics: {
          ...(model === mapModel('GPT-4o-mini') ? extra : {}),
          motifCls: rec.cls,
          motifDet: rec.det,
          motifCon: rec.con,
          level2Avg: rec.l2,
        },
      });
    }
    if (rows.length !== 9) throw new Error(`llmtm: expected 9 models, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
