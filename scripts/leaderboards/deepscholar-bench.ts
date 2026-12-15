// DeepScholar-Bench: official live leaderboard table on guestrin-lab.github.io/deepscholar-leaderboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://guestrin-lab.github.io/deepscholar-leaderboard/leaderboard/deepscholar_bench_leaderboard.html';

const board: Leaderboard = {
  benchmark: 'deepscholar-bench',
  url: URL,
  feed: URL,
  terms: 'Public leaderboard published by the DeepScholar-Bench authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  headline: 'Mean of the seven reported synthesis, retrieval, and verifiability metrics scaled to percentages.',
  harnesses: 'system',
  aliases: {
    GPT4_1: 'gpt-4-1',
    'GPT4.1': 'gpt-4-1',
  },
  stats: {
    organization: { name: 'Organization', unit: '%', better: 'higher' },
    nugget_coverage: { name: 'Nugget coverage', unit: '%', better: 'higher' },
    relevance_rate: { name: 'Relevance rate', unit: '%', better: 'higher' },
    document_importance: { name: 'Document importance', unit: '%', better: 'higher' },
    reference_coverage: { name: 'Reference coverage', unit: '%', better: 'higher' },
    citation_precision: { name: 'Citation precision', unit: '%', better: 'higher' },
    claim_coverage: { name: 'Claim coverage', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(URL);
    const t = tables(html)[0];
    if (!t || t.length < 3) throw new Error('DeepScholar-Bench: leaderboard table not found');

    const keys = [
      'organization',
      'nugget_coverage',
      'relevance_rate',
      'document_importance',
      'reference_coverage',
      'citation_precision',
      'claim_coverage',
    ] as const;

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 8) continue;
      const cell = r[0].text;
      // Cell format: "OpenAI DeepResearch Unknown o3" or "Search AI (Gemini-2.5-pro) Unknown Gemini-2.5-pro"
      const parts = cell.split(/\s+Unknown\s+/i);
      const sysName = parts[0]?.trim() ?? cell;
      const modelTag = parts[1]?.trim();
      const paren = sysName.match(/^(.+?)\s*\(([^)]+)\)$/);
      const harness = paren ? paren[1].trim() : sysName;
      const rawModel = modelTag || (paren ? paren[2].trim() : sysName);

      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (let i = 0; i < 7; i++) {
        const v = num(r[1 + i]?.text);
        if (v === undefined) continue;
        const pctVal = round(v * 100);
        metrics[keys[i]] = pctVal;
        vals.push(pctVal);
      }
      if (vals.length < 7) continue;
      rows.push({
        model: guardSnapshot(rawModel),
        harness,
        score: round(vals.reduce((a, b) => a + b, 0) / vals.length),
        metrics,
      });
    }
    if (!rows.length) throw new Error('DeepScholar-Bench: no valid rows');
    return rows;
  },
};

export default board;
