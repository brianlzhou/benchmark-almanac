// The source reports no overall score. The headline is the plain mean of the 4 URO-Bench track Overall scores (Basic/Pro in English/Chinese), computed by this importer.
// Reads the four track tables from the official Ruiqi-Yan/URO-Bench README.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/Ruiqi-Yan/URO-Bench/main/README.md';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'uro-bench',
  url: 'https://github.com/Ruiqi-Yan/URO-Bench',
  feed: FEED,
  static: 'paper',
  terms: 'Public official results published by the authors in the Ruiqi-Yan/URO-Bench repository on GitHub.',
  headline: 'The README reports four Basic/Pro and English/Chinese tracks separately, so this is the plain mean of all four tracks for models scored on all four.',
  parts: {
    repeatEn: { name: 'Repeat (basic English)', unit: '%', better: 'higher' },
    repeatZh: { name: 'Repeat (basic Chinese)', unit: '%', better: 'higher' },
    basicEn: 'Basic English',
    basicZh: 'Basic Chinese',
    proEn: 'Pro English',
    proZh: 'Pro Chinese',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = markdownTables(await fetchText(FEED)).filter((t) => t[0]?.some((c) => /^Overall/.test(c)));
    if (data.length !== 4) throw new Error('Expected four URO-Bench track tables');
    const keys = ['basicEn', 'basicZh', 'proEn', 'proZh'] as const;
    const grouped = new Map<string, { model: string; harness?: string; setting?: string; scores: Record<string, number> }>();
    for (const [i, t] of data.entries()) {
      for (const r of t.slice(1)) {
        const score = num(r[3]);
        if (score === undefined || !r[1]) continue;
        let model = r[1].trim();
        let harness: string | undefined;
        if (model.startsWith('Whisper + ')) {
          model = model.slice(10).trim();
          harness = 'Whisper';
        }
        const miniset = model.includes('(on miniset)');
        model = model.replace(/\s*\(on miniset\)/, '').trim();
        const setting = miniset ? 'miniset' : undefined;
        const k = `${model}|||${harness ?? ''}|||${setting ?? ''}`;
        const cur = grouped.get(k) ?? { model, harness, setting, scores: {} };
        cur.scores[keys[i]] = score;
        if (i < 2) {
          const header = i === 0 ? 'Repeat↑' : 'Repeat-zh↑';
          const repeat = num(r[t[0].indexOf(header)]);
          if (repeat !== undefined) cur.scores[i === 0 ? 'repeatEn' : 'repeatZh'] = repeat;
        }
        grouped.set(k, cur);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const g of grouped.values()) {
      const vals = keys.map((k) => g.scores[k]);
      if (vals.some((v) => v === undefined)) continue;
      rows.push({
        model: g.model,
        ...(g.harness ? { harness: g.harness } : {}),
        ...(g.setting ? { setting: g.setting } : {}),
        score: r2((vals as number[]).reduce((a, b) => a + b, 0) / 4),
        metrics: g.scores,
      });
    }
    return checked(rows, 4);
  },
};

export default board;
