// OpenING (Shanghai AI Laboratory, RUC, SJTU, RIT, CVPR 2025 Oral, arXiv:2411.18499): open-ended interleaved
// image-text generation across 5,400 instances and 56 real-world tasks. Reads the live leaderboard JSON feed
// published on opening-benchmark.github.io. Headline score is Human Evaluation Force Dividing Tie (FDT) win rate
// (%, higher is better), matching the site's default sort column.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const URL = 'https://opening-benchmark.github.io/';
const FEED = `${URL}leaderboard_data.json`;

interface JudgeScores {
  FDT?: string;
  'w/o Tie'?: string;
  'w/ Tie (0)'?: string;
  'w/ Tie (5)'?: string;
}

interface Entry {
  info: { name: string; type?: string; link?: string };
  validation: {
    'Human Evaluation'?: JudgeScores;
    'GPT Evaluation'?: JudgeScores;
    'IntJudge Evaluation'?: JudgeScores;
  };
}

function pct(v?: string): number | undefined {
  if (!v) return undefined;
  const n = Number(v.replace(/%/g, '').trim());
  return Number.isFinite(n) ? n : undefined;
}

const BLENDS: Record<string, string[]> = {
  'GPT-4o+DALL-E3': ['GPT-4o (snapshot unspecified)', 'DALL-E 3'],
  'Gemini1.5+Flux': ['Gemini 1.5 (snapshot unspecified)', 'FLUX.1'],
};

const board: Leaderboard = {
  benchmark: 'opening',
  url: `${URL}#leaderboard`,
  feed: FEED,
  terms: 'Public leaderboard JSON published by the OpenING authors on opening-benchmark.github.io.',
  notModels: /^Human$/i,
  aliases: {
    Emu3: 'emu3-chat',
    Emu2: 'emu2-chat',
  },
  stats: {
    humanWoTie: { name: 'Human win rate (without ties)', unit: '%', better: 'higher' },
    humanWTie0: { name: 'Human win rate (ties as 0)', unit: '%', better: 'higher' },
    humanWTieHalf: { name: 'Human win rate (ties as 0.5)', unit: '%', better: 'higher' },
    gptFdt: { name: 'GPT-4o judge FDT win rate', unit: '%', better: 'higher' },
    gptWoTie: { name: 'GPT-4o judge (without ties)', unit: '%', better: 'higher' },
    gptWTie0: { name: 'GPT-4o judge (ties as 0)', unit: '%', better: 'higher' },
    gptWTieHalf: { name: 'GPT-4o judge (ties as 0.5)', unit: '%', better: 'higher' },
    intJudgeFdt: { name: 'IntJudge FDT win rate', unit: '%', better: 'higher' },
    intJudgeWoTie: { name: 'IntJudge (without ties)', unit: '%', better: 'higher' },
    intJudgeWTie0: { name: 'IntJudge (ties as 0)', unit: '%', better: 'higher' },
    intJudgeWTieHalf: { name: 'IntJudge (ties as 0.5)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ leaderboardData: Entry[] }>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const item of data.leaderboardData ?? []) {
      const name = item.info?.name?.trim();
      if (!name || /^Human$/i.test(name)) continue;

      const hum = item.validation?.['Human Evaluation'];
      const gpt = item.validation?.['GPT Evaluation'];
      const intJ = item.validation?.['IntJudge Evaluation'];
      const score = pct(hum?.FDT);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const add = (k: string, v?: string) => {
        const n = pct(v);
        if (n !== undefined) metrics[k] = n;
      };
      add('humanWoTie', hum?.['w/o Tie']);
      add('humanWTie0', hum?.['w/ Tie (0)']);
      add('humanWTieHalf', hum?.['w/ Tie (5)']);
      add('gptFdt', gpt?.FDT);
      add('gptWoTie', gpt?.['w/o Tie']);
      add('gptWTie0', gpt?.['w/ Tie (0)']);
      add('gptWTieHalf', gpt?.['w/ Tie (5)']);
      add('intJudgeFdt', intJ?.FDT);
      add('intJudgeWoTie', intJ?.['w/o Tie']);
      add('intJudgeWTie0', intJ?.['w/ Tie (0)']);
      add('intJudgeWTieHalf', intJ?.['w/ Tie (5)']);

      const blend = BLENDS[name];
      rows.push({
        model: name,
        ...(blend ? { models: blend } : {}),
        ...(item.info?.type === 'proprietary' ? { open: false } : item.info?.type?.startsWith('open_source') ? { open: true } : {}),
        score,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`Expected at least 10 OpenING rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
