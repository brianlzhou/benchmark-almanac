import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1577.pdf';

const HOSTED_MODELS = ['Claude Sonnet 4.6', 'GPT-5.5', 'GLM 5.1', 'Qwen 3.6 Flash'] as const;

function parseFigure3(text: string): { model: string; generic: number; axisFree: number; forceAware: number; dummy: number }[] {
  const sec = sliceBetween(text, /Per-model prompt-rubric MVR/, /Figure 3:\s*Per-model prompt-rubric MVR/i, 4000);
  const lines = sec.split(/\r?\n/);
  const xLabelIdx = lines.findIndex((l) => /Claude/.test(l) && /GPT-5\.5/.test(l));
  if (xLabelIdx < 0) throw new Error('forcebench-rag: Figure 3 model labels not found');
  const pts: { x: number; v: number }[] = [];
  for (const line of lines.slice(1, xLabelIdx)) {
    for (const m of line.matchAll(/\b(\d{2}\.\d)\b/g)) {
      const x = m.index ?? 0;
      if (x >= 70) pts.push({ x, v: Number(m[1]) });
    }
  }
  pts.sort((a, b) => a.x - b.x);
  if (pts.length !== 16) throw new Error(`forcebench-rag: expected 16 bars in Figure 3, got ${pts.length}`);
  const out = HOSTED_MODELS.map((model, i) => ({
    model,
    generic: pts[i * 4].v,
    axisFree: pts[i * 4 + 1].v,
    forceAware: pts[i * 4 + 2].v,
    dummy: pts[i * 4 + 3].v,
  }));
  const genMean = out.reduce((s, r) => s + r.generic, 0) / 4;
  const faMean = out.reduce((s, r) => s + r.forceAware, 0) / 4;
  if (Math.abs(genMean - 47.25) > 0.2 || Math.abs(faMean - 24.5) > 0.2) {
    throw new Error(`forcebench-rag: Figure 3 aggregate sanity check failed (gen=${genMean}, fa=${faMean})`);
  }
  return out;
}

function parseTable3(text: string): { model: string; genMvr: number; genFs: number; faMvr: number; faFs: number }[] {
  const sec = sliceBetween(text, /Generic\s+Force-aware/, /Table 3:\s*Open-weight judge results/i, 4000);
  const out: { model: string; genMvr: number; genFs: number; faMvr: number; faFs: number }[] = [];
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(/(Qwen3\.5-4B|Llama-3\.2-3B-Instruct|Gemma-3-4B-IT)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
    if (!m) continue;
    out.push({
      model: m[1],
      genMvr: Number(m[2]),
      genFs: Number(m[3]),
      faMvr: Number(m[4]),
      faFs: Number(m[5]),
    });
  }
  if (out.length !== 3) throw new Error(`forcebench-rag: expected 3 open-weight rows in Table 3, got ${out.length}`);
  return out;
}

const board: Leaderboard = {
  benchmark: 'forcebench-rag',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1577/',
  feed: FEED,
  terms: 'Table 3 and Figure 3 from the ForceBench Findings of EMNLP 2026 paper (2026.findings-emnlp.1577, ACL Anthology, CC BY 4.0).',
  headline: 'Monotonicity Violation Rate (MVR, %, lower is better) on the 198-pair ForceBench evaluation set under Generic support and Force-aware prompting from Table 3 and Figure 3.',
  stats: {
    fs: { name: 'Force Sensitivity (FS)', unit: 'score', better: 'higher' },
    axisFreeMvr: { name: 'Minimal Axis-Free Prompt MVR', unit: '%', better: 'lower' },
    dummyMvr: { name: 'Dummy-Axis Control MVR', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const hosted = parseFigure3(text);
    const open = parseTable3(text);
    const rows: LeaderboardRow[] = [];
    for (const h of hosted) {
      const model = guardSnapshot(h.model);
      rows.push({
        model,
        setting: 'Generic support',
        score: round(h.generic, 1),
        metrics: { axisFreeMvr: round(h.axisFree, 1), dummyMvr: round(h.dummy, 1) },
      });
      rows.push({
        model,
        setting: 'Force-aware',
        score: round(h.forceAware, 1),
      });
    }
    for (const o of open) {
      const model = guardSnapshot(o.model);
      rows.push({
        model,
        setting: 'Generic support',
        score: round(o.genMvr, 1),
        metrics: { fs: round(o.genFs, 2) },
      });
      rows.push({
        model,
        setting: 'Force-aware',
        score: round(o.faMvr, 1),
        metrics: { fs: round(o.faFs, 2) },
      });
    }
    if (rows.length !== 14) throw new Error(`forcebench-rag: expected 14 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
