// DSGym (Together AI / UCSD / Stanford): data science agent evaluation suite across shortcut-filtered benchmarks.
// Reads Table 1 from together.ai/blog/dsgym (QRData-Verified, DABStep-easy, DABStep-hard, DAEval-Verified)
// and computes the unweighted mean accuracy (%) across the four verified analysis suites.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://www.together.ai/blog/dsgym';

const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2(?:[- ]?instruct)?|mistral[- ]?large[- ]?2)$/i;

const strip = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

const board: Leaderboard = {
  benchmark: 'dsgym',
  url: PAGE,
  feed: PAGE,
  terms: "Together AI's robots.txt permits crawling /blog/dsgym. Scores are credited to the DSGym authors.",
  headline: 'Unweighted mean accuracy (%) across the four verified DSGym analysis suites: QRData-Verified, DABStep-easy, DABStep-hard, and DAEval-Verified.',
  aliases: {
    'Qwen3 235B Instruct': 'qwen3-235b-a22b-instruct-jul-2025',
    'Qwen3-Coder 480B': 'qwen3-coder-480b-a35b',
    'Deepseek-v3.1': 'deepseek-v3-1',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen3-4B-Instruct': 'qwen3-4b-instruct-2507',
  },
  parts: {
    qrdataVerified: { name: 'QRData-Verified', group: 'Suite' },
    dabstepEasy: { name: 'DABStep-easy', group: 'Suite' },
    dabstepHard: { name: 'DABStep-hard', group: 'Suite' },
    daevalVerified: { name: 'DAEval-Verified', group: 'Suite' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const tables = [...html.matchAll(/<table[\s\S]*?<\/table>/gi)].map((m) => m[0]);
    const target = tables.find((t) => /QRData-Verified/i.test(t) && /DAEval-Verified/i.test(t));
    if (!target) throw new Error('DSGym verified analysis table not found on together.ai/blog/dsgym');
    const rows: LeaderboardRow[] = [];
    for (const tr of target.matchAll(/<tr[\s\S]*?<\/tr>/gi)) {
      const cells = [...tr[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => strip(c[1]));
      if (cells.length !== 5) continue;
      if (/^model$/i.test(cells[0])) continue;
      const nums = cells.slice(1).map((c) => Number(c));
      if (nums.some((n) => !Number.isFinite(n))) continue;
      const [qrdataVerified, dabstepEasy, dabstepHard, daevalVerified] = nums;
      const rawCell = cells[0];
      const settingMatch = rawCell.match(/^(.+?)\s*\((high|medium|low|none)\)$/i);
      const baseName = (settingMatch ? settingMatch[1] : rawCell).trim();
      const setting = settingMatch ? `${settingMatch[2].toLowerCase()} reasoning` : undefined;
      const model = UNDATED_FAMILY.test(baseName) ? `${baseName} (snapshot unspecified)` : baseName;
      const score = Math.round(((qrdataVerified + dabstepEasy + dabstepHard + daevalVerified) / 4) * 100) / 100;
      rows.push({
        model,
        score,
        ...(setting ? { setting } : {}),
        metrics: { qrdataVerified, dabstepEasy, dabstepHard, daevalVerified },
      });
    }
    return checked(rows, 10);
  },
};

export default board;
