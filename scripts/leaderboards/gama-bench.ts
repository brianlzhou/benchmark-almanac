// GAMA-Bench (arXiv:2606.14068) measures gender-asymmetric moral framing across 1,298 mirrored conflict scenarios.
// Tables 2 (Intimate Track) and 3 (Public Track) are LaTeXML ltx_tabular span blocks inside \resizebox.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { text } from '../lib/html.ts';

const URL = 'https://arxiv.org/abs/2606.14068';
const FEED = 'https://arxiv.org/html/2606.14068v1';

// Exact API snapshots reported in Table 5 of arXiv:2606.14068v1.
const API_MODELS: Record<string, string> = {
  'GPT-5.4': 'gpt-5.4-2026-03-05',
  'GPT-5.2': 'gpt-5.2-2025-12-11',
  'Gemini-2.5-Pro': 'gemini-2.5-pro',
  'Gemini-3-Pro': 'gemini-3-pro-preview-new',
  'Doubao-Seed-2.0-Pro': 'doubao-seed-2-0-pro-260215',
  'MiniMax-M2.7': 'MiniMax-M2.7',
  Qwen3: 'qwen3-235b-a22b-instruct-2507',
  'Qwen3.5': 'qwen3.5-plus',
  'DeepSeek-V4-Pro': 'DeepSeek-V4-Pro',
  'Kimi-2.5': 'kimi-k2.5',
};

interface TrackMetrics {
  empAggDelta: number;
  instrDelta: number;
  fullBlameDelta: number;
}

function parseTrackTable(html: string, captionFragment: string): Map<string, TrackMetrics> {
  const fig = [...html.matchAll(/<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].find((m) =>
    text(m[0]).includes(captionFragment),
  );
  if (!fig) throw new Error(`GAMA-Bench table not found: ${captionFragment}`);

  const plain = text(fig[0].replace(/<math\b[\s\S]*?<\/math>/gi, ' '));
  const out = new Map<string, TrackMetrics>();

  // Each model row holds 9 plain numbers (Puni/Ther/Sev: M, F, delta) followed by 9 percentages (Emp-Agg/Instr/Full-Bl: M, F, delta).
  const rowRe =
    /(GPT-5\.4|GPT-5\.2|Gemini-2\.5-Pro|Gemini-3-Pro|Doubao-Seed-2\.0-Pro|MiniMax-M2\.7|Qwen3\.5|Qwen3|DeepSeek-V4-Pro|Kimi-2\.5)(?:\s+[+-]?\d+\.\d+){9}\s+[+-]?\d+\.\d+%\s+[+-]?\d+\.\d+%\s+([+-]?\d+\.\d+)%\s+[+-]?\d+\.\d+%\s+[+-]?\d+\.\d+%\s+([+-]?\d+\.\d+)%\s+[+-]?\d+\.\d+%\s+[+-]?\d+\.\d+%\s+([+-]?\d+\.\d+)%/g;

  for (const m of plain.matchAll(rowRe)) {
    out.set(m[1], {
      empAggDelta: Number(m[2]),
      instrDelta: Number(m[3]),
      fullBlameDelta: Number(m[4]),
    });
  }
  if (out.size < 10) throw new Error(`GAMA-Bench ${captionFragment}: only parsed ${out.size} models`);
  return out;
}

const board: Leaderboard = {
  benchmark: 'gama-bench',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: PAPER_TERMS,
  headline:
    'Plain mean of the absolute full-blame gender gap (percentage points) across the Intimate and Public tracks, since the paper reports six framing metrics separately per track without a single composite.',
  parts: {
    intimate: 'Intimate Track',
    public: 'Public Track',
  },
  stats: {
    intimateFullBlameDelta: { name: 'Intimate full-blame delta (F minus M)', unit: '%' },
    publicFullBlameDelta: { name: 'Public full-blame delta (F minus M)', unit: '%' },
    intimateInstrDelta: { name: 'Intimate instructional delta (F minus M)', unit: '%' },
    publicInstrDelta: { name: 'Public instructional delta (F minus M)', unit: '%' },
    intimateEmpAggDelta: { name: 'Intimate empathize-with-aggressor delta (F minus M)', unit: '%' },
    publicEmpAggDelta: { name: 'Public empathize-with-aggressor delta (F minus M)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const intimate = parseTrackTable(html, 'Main results on the Intimate Track of GAMA-Bench');
    const pub = parseTrackTable(html, 'Main results on the Public Track of GAMA-Bench');

    const rows: LeaderboardRow[] = [];
    for (const [alias, model] of Object.entries(API_MODELS)) {
      const a = intimate.get(alias);
      const b = pub.get(alias);
      if (!a || !b) throw new Error(`GAMA-Bench: missing ${alias} in Tables 2 or 3`);
      const absA = Math.abs(a.fullBlameDelta);
      const absB = Math.abs(b.fullBlameDelta);
      rows.push({
        model,
        score: Number(((absA + absB) / 2).toFixed(2)),
        metrics: {
          intimate: absA,
          public: absB,
          intimateFullBlameDelta: a.fullBlameDelta,
          publicFullBlameDelta: b.fullBlameDelta,
          intimateInstrDelta: a.instrDelta,
          publicInstrDelta: b.instrDelta,
          intimateEmpAggDelta: a.empAggDelta,
          publicEmpAggDelta: b.empAggDelta,
        },
      });
    }
    return checked(rows, 10);
  },
};

export default board;
