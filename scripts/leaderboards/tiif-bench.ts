// TIIF-Bench: text-to-image instruction following across short and long prompts (GPT-4o evaluator).
// Headline is the plain mean of Overall short and Overall long scores (0–100), keeping short/long and
// Basic/Advanced following splits in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { guardSnapshot } from '../lib/boards/lb-ps-pub-snapshot.ts';

const PAGE = 'https://a113n-w3i.github.io/TIIF_Bench/';
const FEED = 'https://a113n-w3i.github.io/TIIF_Bench/table_gpt4o.html';

const board: Leaderboard = {
  benchmark: 'tiif-bench',
  static: 'paper',
  url: PAGE,
  feed: FEED,
  headline: 'Mean of Overall short and Overall long scores (0–100, GPT-4o judge)',
  terms: 'Published by the TIIF-Bench authors on GitHub Pages; source attribution applies.',
  aliases: {
    'SD3.5L (28 step)': 'stable-diffusion-3-5-large',
  },
  parts: {
    overallShort: { name: 'Overall (short)', group: 'Prompt length' },
    overallLong: { name: 'Overall (long)', group: 'Prompt length' },
    basicShort: { name: 'Basic following (short)', group: 'Category' },
    basicLong: { name: 'Basic following (long)', group: 'Category' },
    advancedShort: { name: 'Advanced following (short)', group: 'Category' },
    advancedLong: { name: 'Advanced following (long)', group: 'Category' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const [t] = tables(html);
    if (!t || t.length < 10) throw new Error('TIIF-Bench GPT-4o table not found');

    let open: boolean | undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(3)) {
      if (r.length === 1) {
        const heading = r[0].text;
        if (/Closed-Source/i.test(heading)) open = false;
        else if (/Diffusion|AR based/i.test(heading)) open = true;
        continue;
      }
      if (r.length < 13) continue;
      const rawModel = r[0]?.text.trim();
      const overallShort = num(r[1]?.text);
      const overallLong = num(r[2]?.text);
      if (!rawModel || overallShort === undefined || overallLong === undefined) continue;
      const score = +((overallShort + overallLong) / 2).toFixed(2);
      const metrics: Record<string, number> = { overallShort, overallLong };
      const basicShort = num(r[3]?.text);
      const basicLong = num(r[4]?.text);
      const advancedShort = num(r[11]?.text);
      const advancedLong = num(r[12]?.text);
      if (basicShort !== undefined) metrics.basicShort = basicShort;
      if (basicLong !== undefined) metrics.basicLong = basicLong;
      if (advancedShort !== undefined) metrics.advancedShort = advancedShort;
      if (advancedLong !== undefined) metrics.advancedLong = advancedLong;

      rows.push({
        model: guardSnapshot(rawModel),
        score,
        setting: 'GPT-4o judge',
        open,
        metrics,
      });
    }
    return checked(rows, 25);
  },
};

export default board;
