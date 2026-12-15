import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/pb2-grad-ax-tables.ts';

const ARXIV = '2512.22334';

// Paper bibitems [60]-[77] do not give dated snapshots for GPT-4o, Gemini-2.5-Pro,
// Gemini-2.5-Flash, DeepSeek-R1, Kimi-k2, or variant for Qwen3-VL-235B-A22B:
// all are guarded via guardSnapshot().
const MODEL_MAP: Record<string, string> = {
  'GPT-o3': 'o3',
  'Gemini-3-Pro': 'Gemini 3 Pro',
};

const T5_KEYS = ['chemBench', 'climaQa', 'earthse', 'proteinLm', 'maScQa'] as const;
const T6_KEYS = ['trqa', 'cmPhysBench', 'physics', 'researchBench', 'sciCode', 'astroVisBench'] as const;

export default {
  benchmark: 'scievalkit',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SciEvalKit (arXiv:${ARXIV}, Tables 2, 3, 5, and 6).`,
  headline: 'Overall scientific text capability score (%) across four capability pillars from Table 2, with text capability pillars, 11 individual scientific text benchmarks from Tables 5 and 6, and multimodal capability scores from Table 3 in parts.',
  parts: {
    knowlUnd: { name: 'Knowledge Understanding', group: 'Text Capability' },
    codeGen: { name: 'Code Generation', group: 'Text Capability' },
    symbReason: { name: 'Symbolic Reasoning', group: 'Text Capability' },
    hypothGen: { name: 'Hypothesis Generation', group: 'Text Capability' },
    mmOverall: { name: 'Multimodal Overall', group: 'Multimodal' },
    mmPercep: { name: 'Multimodal Perception (SLAKE)', group: 'Multimodal' },
    mmUnd: { name: 'Multimodal Understanding (SFE)', group: 'Multimodal' },
    mmReason: { name: 'Multimodal Reasoning (MSEarth)', group: 'Multimodal' },
    chemBench: { name: 'ChemBench', group: 'Text Benchmark' },
    climaQa: { name: 'ClimaQA', group: 'Text Benchmark' },
    earthse: { name: 'EarthSE', group: 'Text Benchmark' },
    proteinLm: { name: 'ProteinLM', group: 'Text Benchmark' },
    maScQa: { name: 'MaScQA', group: 'Text Benchmark' },
    trqa: { name: 'TRQA', group: 'Text Benchmark' },
    cmPhysBench: { name: 'CMPhysBench', group: 'Text Benchmark' },
    physics: { name: 'PHYSICS', group: 'Text Benchmark' },
    researchBench: { name: 'ResearchBench', group: 'Text Benchmark' },
    sciCode: { name: 'SciCode', group: 'Text Benchmark' },
    astroVisBench: { name: 'AstroVisBench', group: 'Text Benchmark' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t2 = tables.find((t) => /Table 2:/i.test(t.caption) && /scientific text capability/i.test(t.caption));
    const t3 = tables.find((t) => /Table 3:/i.test(t.caption) && /scientific multimodal capabilities/i.test(t.caption));
    const t5 = tables.find((t) => /Table 5:/i.test(t.caption) && /five scientific benchmarks/i.test(t.caption));
    const t6 = tables.find((t) => /Table 6:/i.test(t.caption) && /six scientific benchmarks/i.test(t.caption));
    if (!t2) throw new Error('scievalkit: Table 2 not found');

    const extra = new Map<string, Record<string, number>>();
    const addExtra = (rawName: string, k: string, v: number | undefined) => {
      if (v === undefined) return;
      const rec = extra.get(rawName) ?? {};
      rec[k] = round(v, 2);
      extra.set(rawName, rec);
    };

    const isSection = (s: string) => !s || /^(?:Model|Closed-Weight|Open-Weight)/i.test(s);

    if (t3) {
      for (const r of t3.rows.slice(1)) {
        const name = (r[0] ?? '').trim();
        if (isSection(name)) continue;
        addExtra(name, 'mmPercep', firstNum(r[1]));
        addExtra(name, 'mmUnd', firstNum(r[2]));
        addExtra(name, 'mmReason', firstNum(r[3]));
        addExtra(name, 'mmOverall', firstNum(r[4]));
      }
    }
    if (t5) {
      for (const r of t5.rows.slice(1)) {
        const name = (r[0] ?? '').trim();
        if (isSection(name)) continue;
        for (let i = 0; i < T5_KEYS.length; i++) addExtra(name, T5_KEYS[i], firstNum(r[1 + i]));
      }
    }
    if (t6) {
      for (const r of t6.rows.slice(1)) {
        const name = (r[0] ?? '').trim();
        if (isSection(name)) continue;
        for (let i = 0; i < T6_KEYS.length; i++) addExtra(name, T6_KEYS[i], firstNum(r[1 + i]));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const rawName = (r[0] ?? '').trim();
      if (isSection(rawName)) continue;
      const overall = firstNum(r[5]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      const ku = firstNum(r[1]);
      const cg = firstNum(r[2]);
      const sr = firstNum(r[3]);
      const hg = firstNum(r[4]);
      if (ku !== undefined) metrics.knowlUnd = round(ku, 2);
      if (cg !== undefined) metrics.codeGen = round(cg, 2);
      if (sr !== undefined) metrics.symbReason = round(sr, 2);
      if (hg !== undefined) metrics.hypothGen = round(hg, 2);

      const more = extra.get(rawName);
      if (more) Object.assign(metrics, more);

      rows.push({
        model: guardSnapshot(MODEL_MAP[rawName] ?? rawName),
        score: round(overall, 2),
        metrics,
      });
    }

    if (rows.length !== 18) throw new Error(`scievalkit: expected 18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
