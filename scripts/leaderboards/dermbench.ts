import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.09195';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^GPT-o4-mini$/i.test(s)) return 'o4-mini';
  if (/^LLaVA-Med-7B$/i.test(s)) return 'LLaVA-Med';
  if (/^InternVL3$/i.test(s)) return 'InternVL3 (size unspecified)';
  if (/^Qwen2\.5-VL$/i.test(s)) return 'Qwen2.5-VL (size unspecified)';
  if (/^Vision-R1$/i.test(s)) return 'Vision-R1';
  if (/^LLaVA-o1$/i.test(s)) return 'LLaVA-o1';
  if (/^HuatuoGPT-Vision$/i.test(s)) return 'HuatuoGPT-Vision';
  return guardSnapshot(s);
}

export default {
  benchmark: 'dermbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from DermBench (arXiv:${ARXIV}, Table 3), licensed under CC BY-NC-SA 4.0.`,
  parts: {
    acc: { name: 'Accuracy', group: 'Clinical Criteria (0-5)', unit: 'score', better: 'higher' },
    safe: { name: 'Safety', group: 'Clinical Criteria (0-5)', unit: 'score', better: 'higher' },
    medg: { name: 'Medical Groundedness', group: 'Clinical Criteria (0-5)', unit: 'score', better: 'higher' },
    cover: { name: 'Coverage', group: 'Clinical Criteria (0-5)', unit: 'score', better: 'higher' },
    reason: { name: 'Reasoning', group: 'Clinical Criteria (0-5)', unit: 'score', better: 'higher' },
    desc: { name: 'Description Quality', group: 'Clinical Criteria (0-5)', unit: 'score', better: 'higher' },
  },
  headline:
    'Plain mean DermBench clinical quality score (0-to-5 scale) averaged across all six dermatologist-aligned criteria (Accuracy, Safety, Medical Groundedness, Coverage, Reasoning, Description) in Table 3 of DermBench (arXiv:2511.09195), with each criterion in parts. Higher is better. Undated Gemini 2.5 Flash / GPT-4o-mini and size-unspecified InternVL3 / Qwen2.5-VL are guarded.',
  aliases: {
    'o4-mini': 'o4-mini',
    'LLaVA-Med': 'llava-med',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) =>
        /Table 3:/i.test(tbl.caption) &&
        tbl.rows.some((r) => /GPT-o4-mini/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('dermbench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = cleanLtxCell(r[0] ?? '');
      const vals = r.slice(1, 7).map(firstNum);
      if (!raw || vals.some((v) => v === undefined)) continue;
      const [acc, safe, medg, cover, reason, desc] = vals as number[];
      rows.push({
        model: mapModel(raw),
        score: round((acc + safe + medg + cover + reason + desc) / 6, 3),
        metrics: { acc, safe, medg, cover, reason, desc },
      });
    }
    if (rows.length !== 9) throw new Error(`dermbench: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
