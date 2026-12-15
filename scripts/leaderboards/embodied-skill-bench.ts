import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/HanZhi306/EmbodiedSkill-Bench';
const FEED = 'https://raw.githubusercontent.com/HanZhi306/EmbodiedSkill-Bench/main/README.md';

export default {
  benchmark: 'embodied-skill-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official EmbodiedSkill-Bench repository README (arXiv:2610.16238).',
  headline: 'With-skill success rate (%) on EmbodiedSkill-Bench across four frontier models from the official repository README, with Native success rate and token reduction in stats.',
  stats: {
    nativeMinutes: { name: 'Native control time per task', unit: 'minutes', better: 'lower', note: 'This mean includes failures.' },
    skillOnlyMinutes: { name: 'Skill-only time per task', unit: 'minutes', better: 'lower', note: 'This mean includes failures.' },
    nativeSr: { name: 'Native success rate', unit: '%', better: 'higher' },
    tokenReduction: { name: 'Token reduction', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 5 && /^Agent$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Native SR/i.test(cleanCell(g[0]?.[1] ?? '')) && /With-skill SR/i.test(cleanCell(g[0]?.[2] ?? '')),
    );
    if (!t) throw new Error('embodied-skill-bench: skill comparison table not found');
    const timing = tables.find(t => cleanCell(t[0][0]) === 'GPT-6-Astra configuration' && cleanCell(t[0][4] ?? '') === 'Time / task (min)');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const ws = firstNum(r[2]);
      if (ws === undefined) continue;
      const metrics: Record<string, number> = {};
      if (cleanCell(r[0]) === 'GPT-6-Astra' && timing) {
        for (const row of timing.slice(1)) {
          const label = cleanCell(row[0]);
          const minutes = firstNum(row[4]);
          if (minutes === undefined) continue;
          if (label === 'Native control' && firstNum(row[1]) === firstNum(r[1])) metrics.nativeMinutes = minutes;
          if (label === 'Skill-only' && firstNum(row[1]) === ws) metrics.skillOnlyMinutes = minutes;
        }
      }
      const nat = firstNum(r[1]); if (nat !== undefined) metrics.nativeSr = nat;
      const red = firstNum(r[4]); if (red !== undefined) metrics.tokenReduction = red;
      rows.push({ model, score: ws, metrics });
    }
    if (rows.length !== 4) throw new Error(`embodied-skill-bench: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
