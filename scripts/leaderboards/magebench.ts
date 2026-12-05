import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { uncertain } from '../lib/boards/arxiv-span-tables.ts';
import { numeric } from '../lib/boards/west-flagships.ts';
const feed = 'https://huggingface.co/spaces/microsoft/MageBench-Leaderboard/raw/main/commit_results.jsonl';
export default {
  benchmark: 'magebench', url: 'https://huggingface.co/spaces/microsoft/MageBench-Leaderboard', feed,
  terms: 'Microsoft publishes checked submissions in the public Space source.',
  headline: 'The source has no suite aggregate. The headline is WebUI Global AES on the full test set. Mini scores are excluded.',
  parts: { sokobanGlobal: { name: 'Sokoban Global', unit: 'score' }, sokobanOnline: { name: 'Sokoban Online', unit: 'score' }, footballOnline: { name: 'Football Online', unit: 'score' } },
  async fetch() {
    const data = (await fetchText(feed)).trim().split('\n').map(l => JSON.parse(l) as Record<string, unknown>);
    const full = data.filter(r => r.Subset === 'all' && r.State === 'Checked' && r.Name === 'MageBench' && !/^(Idle|Random) Baseline$/.test(String(r.BaseModel)));
    const rows: LeaderboardRow[] = full.filter(r => r['Env.'] === 'WebUI' && r['Target-research'] === 'Model-Eval-Global').map(r => {
      const metrics: Record<string, number> = {};
      for (const [env, mode, key] of [['Sokoban', 'Global', 'sokobanGlobal'], ['Sokoban', 'Online', 'sokobanOnline'], ['Football', 'Online', 'footballOnline']]) {
        const part = full.filter(p => p.BaseModel === r.BaseModel && p['Env.'] === env && p['Target-research'] === `Model-Eval-${mode}`);
        if (part.length > 1) throw new Error('Duplicate MageBench part');
        if (part.length) metrics[key] = numeric(part[0].Score);
      }
      return { model: uncertain(String(r.BaseModel)), score: numeric(r.Score), setting: 'Full test, unified prompt', link: String(r.Link), metrics };
    });
    if (!rows.length) throw new Error('MageBench full WebUI Global results missing');
    return rows;
  },
} satisfies Leaderboard;
