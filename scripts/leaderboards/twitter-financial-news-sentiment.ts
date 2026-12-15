// Twitter Financial News Sentiment (TFNS): benchmark table from FinGPT v3 sentiment analysis suite.
// Parses the markdown results table in FinGPT_Sentiment_Analysis_v3/README.md: Weighted F1 (0–1) as headline,
// with ACC/F1 Micro and Macro F1 in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { guardSnapshot } from '../lib/boards/lb-ps-pub-snapshot.ts';

const PAGE = 'https://github.com/AI4Finance-Foundation/FinGPT/tree/master/fingpt/FinGPT_Sentiment_Analysis_v3';
const FEED = 'https://raw.githubusercontent.com/AI4Finance-Foundation/FinGPT/master/fingpt/FinGPT_Sentiment_Analysis_v3/README.md';

function cleanHeader(cell: string): string {
  // Unwrap markdown links like [ChatGLM2](https://github.com/THUDM/ChatGLM2-6B)
  const link = cell.match(/\[([^\]]+)\]\(([^)]+)\)/);
  let name = (link ? link[1] : cell).replace(/[*_`]|<\/?ins>/g, '').trim();
  if (/^v\.?3/i.test(name)) name = `FinGPT ${name.replace(/^v\.3/i, 'v3')}`;
  if (name === 'ChatGLM2') return 'ChatGLM2-6B';
  if (name === 'Llama2') return 'Llama-2-7b-chat';
  return name;
}

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

const board: Leaderboard = {
  benchmark: 'twitter-financial-news-sentiment',
  static: 'paper',
  host: 'FinGPT',
  url: PAGE,
  feed: FEED,
  headline: 'Weighted F1 score (0–1) on TFNS',
  terms: 'Published by AI4Finance-Foundation (FinGPT) on GitHub (MIT license); source attribution applies.',
  stats: {
    accF1Micro: { name: 'Accuracy / Micro F1', unit: 'score', better: 'higher' },
    f1Macro: { name: 'Macro F1', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const lines = md.split('\n');
    const hdrIdx = lines.findIndex((l) => /^\|\s*\*\*Weighted F1\*\*/i.test(l));
    if (hdrIdx < 0) throw new Error('FinGPT Weighted F1 benchmark table not found');
    const headers = splitRow(lines[hdrIdx]).slice(1).map(cleanHeader);

    let section: 'weighted' | 'micro' | 'macro' = 'weighted';
    const weighted: (number | undefined)[] = [];
    const micro: (number | undefined)[] = [];
    const macro: (number | undefined)[] = [];

    for (let i = hdrIdx + 2; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line.startsWith('|')) break;
      const cells = splitRow(line);
      const label = cells[0].replace(/[*_`]/g, '').trim();
      if (/^ACC\/F1 Micro/i.test(label)) {
        section = 'micro';
        continue;
      }
      if (/^(?:F1 Macro|Macro F1)/i.test(label)) {
        section = 'macro';
        continue;
      }
      if (/^TFNS\b/i.test(label)) {
        const vals = cells.slice(1).map((c) => num(c.replace(/[*_`]|<\/?ins>/g, '')));
        if (section === 'weighted') weighted.push(...vals);
        else if (section === 'micro') micro.push(...vals);
        else if (section === 'macro') macro.push(...vals);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < headers.length; i++) {
      const score = weighted[i];
      if (!headers[i] || score === undefined) continue;
      const metrics: Record<string, number> = {};
      if (micro[i] !== undefined) metrics.accF1Micro = micro[i]!;
      if (macro[i] !== undefined) metrics.f1Macro = macro[i]!;
      rows.push({
        model: guardSnapshot(headers[i]),
        score,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checked(rows, 10);
  },
};

export default board;
