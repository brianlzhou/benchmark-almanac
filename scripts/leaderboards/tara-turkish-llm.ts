// TARA (Turkish Advanced Reasoning Assessment): 100 synthetic Turkish QA items across 10 domains (AFL-3.0).
// Reads the Turkish leaderboard table in README.md (its header aligns 1:1 with all 13 columns, unlike the English header).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const URL = 'https://huggingface.co/datasets/emre/TARA_Turkish_LLM_Benchmark';
const FEED = 'https://huggingface.co/datasets/emre/TARA_Turkish_LLM_Benchmark/raw/main/README.md';

const DOMAIN_COLS: [RegExp, string, string][] = [
  [/Bilimsel/i, 'scientificRag', 'Scientific (RAG)'],
  [/Etik/i, 'ethics', 'Ethics'],
  [/Senaryo/i, 'scenario', 'Scenario'],
  [/Yarat/i, 'creative', 'Creative'],
  [/Mant/i, 'logical', 'Logical'],
  [/Matematik/i, 'math', 'Math'],
  [/Planlama/i, 'planning', 'Planning'],
  [/Python/i, 'python', 'Python'],
  [/SQL/i, 'sql', 'SQL'],
  [/Tarihsel/i, 'historicalRag', 'Historical (RAG)'],
];

const board: Leaderboard = {
  benchmark: 'tara-turkish-llm',
  url: URL,
  feed: FEED,
  terms: 'The TARA dataset card and leaderboard are published publicly on Hugging Face under the AFL-3.0 license.',
  static: 'paper',
  parts: Object.fromEntries(DOMAIN_COLS.map(([, k, name]) => [k, { name, group: 'Domain', unit: '%' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = markdownTables(md).find(
      (t) => t[0]?.some((c) => /Sıra/i.test(c)) && t[0]?.some((c) => /Genel/i.test(c)),
    );
    if (!tbl) throw new Error('TARA leaderboard table not found in README.md');
    const head = tbl[0];
    const iModel = head.findIndex((c) => /^Model$/i.test(c));
    const iOverall = head.findIndex((c) => /Genel/i.test(c));
    if (iModel < 0 || iOverall < 0) throw new Error('TARA table missing Model or Genel Başarı column');
    const domIdx = DOMAIN_COLS.map(([re, k]) => [head.findIndex((c) => re.test(c)), k] as const);
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = r[iModel]?.trim();
      const score = num(r[iOverall]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [idx, k] of domIdx) {
        const v = idx >= 0 ? num(r[idx]) : undefined;
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({
        model,
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 20) throw new Error(`TARA returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
