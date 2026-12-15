// LLaVA-Bench (Wilder): open-ended daily-life visual chat benchmark from the LLaVA-NeXT stronger-LLMs release.
// Reads the official summary table published by the LLaVA team on GitHub Pages.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://llava-vl.github.io/blog/2024-05-10-llava-next-stronger-llms/';

const board: Leaderboard = {
  benchmark: 'llava-bench-wilder',
  url: URL,
  feed: URL,
  headline: 'LLaVA-Bench (Wilder) Small split GPT4V-Eval score (%), with Medium split reported as a stat where evaluated.',
  terms: 'Public evaluation table published by the LLaVA team on GitHub Pages.',
  aliases: {
    'Intern-VL-1.5': 'internvl-chat-v1-5',
  },
  stats: {
    trainingSamples: { name: 'Training samples', unit: 'thousands', note: 'Total training data in thousands of samples, as shown in the release table.' },
    medium: { name: 'Wilder Medium (1,020 examples)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const cleanHtml = html.replace(/<!--[\s\S]*?-->/g, '');
    const allTables = tables(cleanHtml);
    const target = allTables.find((t) =>
      t[0]?.some((c) => /LLaVA-Bench Wilder \(Small/i.test(c.text)),
    );
    if (!target) throw new Error('LLaVA-Bench (Wilder) summary table not found');
    const details = allTables.find((t) => t[1]?.[0]?.text === 'Model Size' && t[1]?.[1]?.text === 'Total');
    const total = details?.find((r) => r[0]?.text === 'Total Training Data (#Samples)')?.[1];
    if (!details || total?.attrs.colspan !== '3' || !/^\d+K$/.test(total.text)) throw new Error('Wilder release table changed');
    // Exact spellings in the release table and in the Wilder table, respectively.
    const names: Record<string, string> = {
      'LLaMA-3-LLaVA-NeXT-8B': 'LLaMA3-LLaVA-Next-8B',
      'LLaVA-NeXT-72B': 'LLaVA-Next-72B',
      'LLaVA-NeXT-110B': 'LLaVA-Next-110B',
    };
    const sizes = new Map<string, number>();
    details[0].slice(1).forEach(({ text }, i) => {
      const size = details[1][i + 2]?.text.match(/^(\d+(?:\.\d+)?)B$/);
      if (!names[text] || !size) throw new Error('Unknown Wilder release column: ' + text);
      sizes.set(names[text], Number(size[1]));
    });
    if (sizes.size !== 3) throw new Error('Expected three Wilder release columns');
    const rows: LeaderboardRow[] = [];
    for (const r of target.slice(1)) {
      if (r.length < 3) continue;
      const raw = r[0].text.trim();
      const small = num(r[1].text);
      if (!raw || small === undefined) continue;
      const medium = num(r[2].text);
      const model = /^gpt4-?v$/i.test(raw) ? `${raw} (snapshot unspecified)` : raw;
      const params = sizes.get(raw);
      const metrics: Record<string, number> = {};
      if (medium !== undefined) metrics.medium = medium;
      if (params !== undefined) metrics.trainingSamples = Number(total.text.slice(0, -1));
      rows.push({
        model,
        score: small,
        ...(params !== undefined ? { params } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`LLaVA-Bench (Wilder) returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
