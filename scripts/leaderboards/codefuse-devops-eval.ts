// DevOps-Eval (CodeFuse): bilingual DevOps examination benchmark across eight lifecycle stages.
// Reads the Zero Shot and Five Shot DevOps tables from the official GitHub README.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { guardSnapshot } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://github.com/codefuse-ai/codefuse-devops-eval#-leaderboard';
const FEED = 'https://raw.githubusercontent.com/codefuse-ai/codefuse-devops-eval/main/README.md';

const STAGES = ['plan', 'code', 'build', 'test', 'release', 'deploy', 'operate', 'monitor'] as const;

const board: Leaderboard = {
  benchmark: 'codefuse-devops-eval',
  url: PAGE,
  feed: FEED,
  terms: 'Public GitHub repository README published by CodeFuse AI.',
  aliases: {
    'Baichuan2-13B-Base': 'baichuan2-13b',
    'Baichuan2-7B-Base': 'baichuan-2-7b',
    'Qwen-7B-Base': 'qwen-7b',
    'Internlm-7B-Base': 'internlm-7b',
  },
  parts: {
    plan: { name: 'Plan', unit: '%', better: 'higher' },
    code: { name: 'Code', unit: '%', better: 'higher' },
    build: { name: 'Build', unit: '%', better: 'higher' },
    test: { name: 'Test', unit: '%', better: 'higher' },
    release: { name: 'Release', unit: '%', better: 'higher' },
    deploy: { name: 'Deploy', unit: '%', better: 'higher' },
    operate: { name: 'Operate', unit: '%', better: 'higher' },
    monitor: { name: 'Monitor', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const devopsTables = markdownTables(md).filter(
      (t) => t[0]?.[0]?.toLowerCase().includes('modelname') && t[0]?.some((c) => c.toLowerCase() === 'plan') && t[0]?.some((c) => c.toLowerCase() === 'avg'),
    );
    if (devopsTables.length < 2) throw new Error(`DevOps-Eval expected 2 DevOps tables (0-shot and 5-shot), got ${devopsTables.length}`);
    const settings = ['0-shot', '5-shot'] as const;
    const rows: LeaderboardRow[] = [];
    for (let ti = 0; ti < 2; ti++) {
      for (const r of devopsTables[ti].slice(1)) {
        const model = r[0]?.trim();
        const avg = num(r[9]);
        if (!model || avg === undefined) continue;
        const metrics: Record<string, number> = {};
        STAGES.forEach((stage, idx) => {
          const v = num(r[idx + 1]);
          if (v !== undefined) metrics[stage] = v;
        });
        rows.push({
          model: guardSnapshot(model),
          score: avg,
          setting: settings[ti],
          metrics,
        });
      }
    }
    if (rows.length < 20) throw new Error(`DevOps-Eval expected >= 20 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
