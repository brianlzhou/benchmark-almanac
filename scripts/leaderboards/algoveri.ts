// AlgoVeri (arXiv:2602.09464, ICML 2026 Spotlight): aligned verified code generation across 77 classical
// algorithms in Dafny, Verus and Lean. Reads Table 2 (LaTeXML span-tabular figure) from arXiv HTML; exact
// model checkpoints come from Table 3.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';

const FEED = 'https://arxiv.org/html/2602.09464';

function parseSpanTabular(figHtml: string): string[][] {
  const rows: string[][] = [];
  const trStarts = [...figHtml.matchAll(/<span\b[^>]*class="[^"]*\bltx_tr\b[^"]*"[^>]*>/gi)].map((m) => m.index!);
  for (let i = 0; i < trStarts.length; i++) {
    const chunk = figHtml.slice(trStarts[i], trStarts[i + 1] ?? figHtml.length);
    const tdStarts = [...chunk.matchAll(/<span\b[^>]*class="[^"]*\bltx_td\b[^"]*"[^>]*>/gi)];
    const cells: string[] = [];
    for (let j = 0; j < tdStarts.length; j++) {
      const s = tdStarts[j].index! + tdStarts[j][0].length;
      const e = tdStarts[j + 1]?.index ?? chunk.length;
      const raw = chunk
        .slice(s, e)
        .replace(/<figcaption[\s\S]*$/i, '')
        .replace(/<math\b[^>]*alttext="([^"]*)"[^>]*>[\s\S]*?<\/math>/gi, '$1')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      const cs = Number(tdStarts[j][0].match(/ltx_colspan_(\d+)/)?.[1] ?? 1);
      cells.push(raw);
      for (let k = 1; k < cs; k++) cells.push('');
    }
    if (cells.length) rows.push(cells);
  }
  return rows;
}

function firstNum(s: string | undefined): number | undefined {
  if (!s) return undefined;
  const m = s.replace(/\\pm.*$/, '').trim().match(/^-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : undefined;
}

const board: Leaderboard = {
  benchmark: 'algoveri',
  static: 'paper',
  url: 'https://arxiv.org/abs/2602.09464',
  feed: `${FEED} (Table 2 and Table 3)`,
  terms: PAPER_TERMS,
  headline: 'Plain mean of semantically validated (Full Mark) pass rates across Dafny, Verus and Lean (77 aligned algorithms each) from Table 2.',
  aliases: {
    'GPT-5.3 Codex': 'gpt-5-3-codex',
    'Gemini-3 flash': 'gemini-3-flash',
    'GPT-5 mini': 'gpt-5-mini',
    'GPT-OSS-120B': 'gpt-oss-120b',
    'Qwen3-235B-A22B-Instruct': 'qwen3-235b-a22b-instruct-jul-2025',
    'Qwen3-Next-80B-A3B-Thinking': 'qwen3-next-80b-a3b',
    'Devstral-2-123B-Instruct': 'devstral-2',
  },
  parts: {
    dafny: { name: 'Dafny (Full Mark)', unit: '%', better: 'higher' },
    verus: { name: 'Verus (Full Mark)', unit: '%', better: 'higher' },
    lean: { name: 'Lean (Full Mark)', unit: '%', better: 'higher' },
  },
  stats: {
    dafnyVerified: { name: 'Dafny (Compiler Verified)', unit: '%', better: 'higher' },
    verusVerified: { name: 'Verus (Compiler Verified)', unit: '%', better: 'higher' },
    leanVerified: { name: 'Lean (Compiler Verified)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const t2 = figs.find((f) => /Benchmarking results on/i.test(f));
    if (!t2) throw new Error('AlgoVeri Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let currentModel = '';

    for (const r of parseSpanTabular(t2)) {
      if (r.length < 8) continue;
      const budgetRaw = r[1]?.replace(/\\times/g, 'x').replace(/\s+/g, '').trim();
      if (!/^\d+x\d+$/.test(budgetRaw ?? '')) continue;

      if (r[0]?.trim()) currentModel = r[0].trim();
      if (!currentModel) continue;

      const dafnyVer = firstNum(r[2]);
      const dafnyFull = firstNum(r[3]);
      const verusVer = firstNum(r[4]);
      const verusFull = firstNum(r[5]);
      const leanVer = firstNum(r[6]);
      const leanFull = firstNum(r[7]);
      if (dafnyFull === undefined || verusFull === undefined || leanFull === undefined) continue;

      const meanFull = Math.round(((dafnyFull + verusFull + leanFull) / 3) * 100) / 100;
      const isOpen = /GPT-OSS|Qwen|Devstral/i.test(currentModel);
      const isThinking = /Thinking/i.test(currentModel);
      const setting = isThinking ? `${budgetRaw}, Thinking` : budgetRaw;

      const metrics: Record<string, number> = {
        dafny: dafnyFull,
        verus: verusFull,
        lean: leanFull,
      };
      if (dafnyVer !== undefined) metrics.dafnyVerified = dafnyVer;
      if (verusVer !== undefined) metrics.verusVerified = verusVer;
      if (leanVer !== undefined) metrics.leanVerified = leanVer;

      rows.push({
        model: currentModel,
        setting,
        open: isOpen,
        score: meanFull,
        metrics,
      });
    }
    if (rows.length < 11) throw new Error(`AlgoVeri parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
