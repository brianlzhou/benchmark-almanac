// Amazon FMR-Bench internal evaluation table from the Amazon Ergo launch page.
// AI SWE pass@1 is used as the headline score, with Ultra Long Horizon and Code Quality stored as parts and measures.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const PAGE = 'https://www.aboutamazon.com/amazon-ergo';

const board: Leaderboard = {
  benchmark: 'fmr-bench-amazon',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (FMR-Bench internal comparison table)`,
  headline: 'AI SWE pass@1 stands in as the headline score, with Ultra Long Horizon pass@1 and Code Quality rubric score kept as parts.',
  terms: 'Public Amazon Frontier Model Research launch page. Benchmark Almanac credits Amazon and links the source.',
  aliases: {
    'Ergo (ours)': 'amazon-ergo',
    'Fable 5.2': 'claude-fable-5-2',
    'Opus 5.5': 'claude-opus-5-5',
    'Opus 4.8': 'claude-opus-4-8',
  },
  parts: {
    aiSwe: { name: 'AI SWE', unit: '%' },
    ultraLongHorizon: { name: 'Ultra Long Horizon', unit: '%' },
    codeQuality: { name: 'Code Quality', unit: 'score' },
  },
  measures: {
    aiSwe: 'ai-swe',
    ultraLongHorizon: 'ultra-long-horizon',
    codeQuality: 'code-quality',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const all = tables(await fetchText(PAGE));
    const t = all.find((tbl) => tbl.some((r) => r[0]?.text === 'FMR-Bench internal'));
    if (!t) throw new Error('FMR-Bench table missing');
    const headIdx = t.findIndex((r) => r[0]?.text === 'Category' && r[1]?.text === 'Benchmark');
    if (headIdx < 0) throw new Error('FMR-Bench header row missing');
    const groups = (t[headIdx - 1] ?? []).flatMap(c => {
      // Ergo has its own header cell, marked gopen beside the seven-column open group.
      const open = c.text === 'Open weights' || c.attrs.class?.split(' ').includes('gopen') ? true
        : c.text === 'Closed weights (reference)' ? false : undefined;
      return Array<boolean | undefined>(Number(c.attrs.colspan ?? 1)).fill(open);
    });
    if (groups.length !== t[headIdx].length) throw new Error('FMR-Bench weight headers do not align');
    const models = t[headIdx].slice(2).map((c) => c.text.trim());
    // Row 0 of FMR-Bench has leading category cell; subsequent rows span Category so offset is 1 instead of 2
    const rowScores = (label: string): (number | undefined)[] => {
      const r = t.find((row) => row.some((c) => c.text === label));
      if (!r) return [];
      const offset = r[0]?.text === label ? 1 : 2;
      return r.slice(offset).map((c) => num(c.text));
    };
    const aiSwe = rowScores('AI SWE pass@1');
    const ulh = rowScores('Ultra Long Horizon pass@1');
    const cq = rowScores('Code Quality Rubric score');
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < models.length; i++) {
      const model = models[i];
      const score = aiSwe[i];
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = { aiSwe: score };
      if (ulh[i] !== undefined) metrics.ultraLongHorizon = ulh[i]!;
      if (cq[i] !== undefined) metrics.codeQuality = cq[i]!;
      rows.push({ model, score, metrics, open: groups[i + 2] });
    }
    if (!rows.length) throw new Error('FMR-Bench rows missing');
    return rows;
  },
};

export default board;
