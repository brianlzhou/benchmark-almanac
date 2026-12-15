import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-industry.246.pdf';

const ROW1_MODELS = ['gpt-oss-20b', 'gpt-oss-120b', 'gpt-5.4-mini'] as const;
const ROW2_MODELS = ['Qwen3.5-9B', 'Qwen3.5-27B', 'Qwen3.5-122B-A10B'] as const;

function parseFigure4(text: string): Map<string, number[]> {
  const page = text.split('\f').find((p) => /Figure 4:\s*Completion rate of the nine revision methods/i.test(p));
  if (!page) throw new Error('revpropbench: Figure 4 page not found');
  const lines = page.split(/\r?\n/);
  const r1Start = lines.findIndex((l) => /gpt-oss-20b/.test(l) && /gpt-5\.4-mini/.test(l));
  const r2Start = lines.findIndex((l) => /Qwen3\.5-9B/.test(l) && /Qwen3\.5-122B/.test(l));
  const figEnd = lines.findIndex((l) => /Figure 4:/.test(l));
  if (r1Start < 0 || r2Start < 0 || figEnd < 0) throw new Error('revpropbench: Figure 4 bands not found');

  const bands: [number, number][] = [
    [20, 85],
    [85, 155],
    [155, 240],
  ];
  const extractRow = (slice: string[], names: readonly string[], out: Map<string, number[]>) => {
    const pts: { x: number; v: number }[][] = [[], [], []];
    for (const line of slice) {
      for (const m of line.matchAll(/\b(\d{2}\.\d)\b/g)) {
        const x = m.index ?? 0;
        const v = Number(m[1]);
        for (let b = 0; b < 3; b++) {
          if (x >= bands[b][0] && x < bands[b][1]) {
            pts[b].push({ x, v });
            break;
          }
        }
      }
    }
    for (let b = 0; b < 3; b++) {
      pts[b].sort((a, c) => a.x - c.x);
      if (pts[b].length !== 9) {
        throw new Error(`revpropbench: expected 9 bars for ${names[b]}, got ${pts[b].length}`);
      }
      out.set(names[b], pts[b].map((p) => p.v));
    }
  };

  const out = new Map<string, number[]>();
  extractRow(lines.slice(r1Start + 1, r2Start), ROW1_MODELS, out);
  extractRow(lines.slice(r2Start + 1, figEnd), ROW2_MODELS, out);
  return out;
}

function parseTable1Latency(text: string): Map<string, number> {
  const sec = sliceBetween(text, /R\s*EFLECT\s+MED\s+S\s*ELECT/, /Table 1:\s*Average latency/i, 4000);
  const out = new Map<string, number>();
  const aliases: Record<string, string> = {
    'gpt-oss-20b': 'gpt-oss-20b',
    'gpt-oss-120b': 'gpt-oss-120b',
    'gpt-5.4-mini': 'gpt-5.4-mini',
    'qwen3.5-9b': 'Qwen3.5-9B',
    'qwen3.5-27b': 'Qwen3.5-27B',
    'qwen3.5-122b': 'Qwen3.5-122B-A10B',
  };
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(/^\s*(gpt-oss-\d+b|gpt-5\.4-mini|qwen3\.5-\d+b)\s+(\d+\.\d+)\s*s\b/i);
    if (!m) continue;
    const key = aliases[m[1].toLowerCase()];
    if (key) out.set(key, Number(m[2]));
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'revpropbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-industry.246/',
  feed: FEED,
  terms: 'Figure 4 and Table 1 from the RevPropBench EMNLP 2026 Industry Track paper (2026.emnlp-industry.246, ACL Anthology, CC BY 4.0).',
  headline: 'Single-pass J+H completion rate (%) averaged over 5 seeds on the 120-sample RevPropBench test split from Figure 4, with test-time compute methods (k=5) and J+H latency in stats.',
  stats: {
    jOnly: { name: 'J baseline (artifact only)', unit: '%', better: 'higher' },
    hOnly: { name: 'H baseline (history only)', unit: '%', better: 'higher' },
    reflect: { name: 'REFLECT (k=5)', unit: '%', better: 'higher' },
    med: { name: 'MED (k=5)', unit: '%', better: 'higher' },
    select: { name: 'SELECT (k=5)', unit: '%', better: 'higher' },
    latency: { name: 'J+H average latency', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const bars = parseFigure4(text);
    const lat = parseTable1Latency(text);
    const rows: LeaderboardRow[] = [];
    for (const model of [...ROW1_MODELS, ...ROW2_MODELS]) {
      const vals = bars.get(model);
      if (!vals) throw new Error(`revpropbench: missing Figure 4 values for ${model}`);
      const [j, h, jh, reflect, _or, _and, _maj, med, select] = vals;
      const metrics: Record<string, number> = {
        jOnly: round(j, 1),
        hOnly: round(h, 1),
        reflect: round(reflect, 1),
        med: round(med, 1),
        select: round(select, 1),
      };
      const sec = lat.get(model);
      if (sec !== undefined) metrics.latency = round(sec, 1);
      const isGpt = model.startsWith('gpt-');
      rows.push({
        model,
        setting: isGpt ? 'J+H (medium reasoning)' : 'J+H (reasoning)',
        score: round(jh, 1),
        metrics,
      });
    }
    if (rows.length !== 6) throw new Error(`revpropbench: expected 6 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
