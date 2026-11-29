// CrossCodeEval: A Diverse and Multilingual Benchmark for Cross-File Code Completion (NeurIPS 2023, arXiv:2310.11248).
// Reads Code Match Exact Match and Edit Similarity across Python, Java, TypeScript, and C# from Tables 2 and 7 via paperHtml.
// Headline is unweighted mean Code Match Exact Match (%) across the four languages.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2310.11248';

function parseCodeMatchSection(fig: string): LeaderboardRow[] {
  const rows: LeaderboardRow[] = [];
  let inCodeMatch = false;
  let currentModel = '';
  for (const tr of fig.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
    if (!c.length) continue;
    const joined = c.join(' ');
    if (/Code Match/i.test(joined)) {
      inCodeMatch = true;
      continue;
    }
    if (/Identifier Match/i.test(joined)) {
      inCodeMatch = false;
      break;
    }
    if (!inCodeMatch || c.length < 9 || /^EM$/i.test(c[1]) || /^Python$/i.test(c[1])) continue;
    const label = c[0].trim();
    let setting = 'In-file only';
    if (/^\+\s*Retrieval w\/ Ref/i.test(label)) {
      setting = 'With retrieval and reference';
    } else if (/^\+\s*Retrieval/i.test(label)) {
      setting = 'With BM25 cross-file retrieval';
    } else {
      currentModel = label;
    }
    const pyEm = num(c[1]);
    const pyEs = num(c[2]);
    const javaEm = num(c[3]);
    const javaEs = num(c[4]);
    const tsEm = num(c[5]);
    const tsEs = num(c[6]);
    const csEm = num(c[7]);
    const csEs = num(c[8]);
    if (!currentModel || pyEm === undefined || javaEm === undefined || tsEm === undefined || csEm === undefined) continue;
    const meanEm = Math.round(((pyEm + javaEm + tsEm + csEm) / 4) * 100) / 100;
    const metrics: Record<string, number> = {
      pythonEm: pyEm,
      javaEm,
      typescriptEm: tsEm,
      csharpEm: csEm,
    };
    if (pyEs !== undefined && javaEs !== undefined && tsEs !== undefined && csEs !== undefined) {
      metrics.avgEditSim = Math.round(((pyEs + javaEs + tsEs + csEs) / 4) * 100) / 100;
    }
    const modelName = /^GPT-3\.5-turbo$/i.test(currentModel) ? `${currentModel} (snapshot unspecified)` : currentModel;
    rows.push({ model: modelName, score: meanEm, setting, metrics });
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'crosscodeeval',
  static: 'paper',
  url: 'https://arxiv.org/abs/2310.11248',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Mean Code Match exact match (%) across Python, Java, TypeScript, and C# in CrossCodeEval (Tables 2 and 7).',
  parts: {
    pythonEm: { name: 'Python', group: 'Language (Code EM)', unit: '%' },
    javaEm: { name: 'Java', group: 'Language (Code EM)', unit: '%' },
    typescriptEm: { name: 'TypeScript', group: 'Language (Code EM)', unit: '%' },
    csharpEm: { name: 'C#', group: 'Language (Code EM)', unit: '%' },
  },
  stats: {
    avgEditSim: { name: 'Mean edit similarity', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const fig2 = figs.find((f) => /Performance of various code LMs on CrossCodeEval/i.test(text(f)));
    const fig7 = figs.find((f) => /Evaluation of additional code LMs on CrossCodeEval/i.test(text(f)));
    if (!fig2) throw new Error('CrossCodeEval Table 2 missing');
    const rows = [...parseCodeMatchSection(fig2), ...(fig7 ? parseCodeMatchSection(fig7) : [])];
    if (rows.length < 20) throw new Error(`CrossCodeEval expected at least 20 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
