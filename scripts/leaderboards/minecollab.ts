// MineCollab (UC San Diego): multi-agent Minecraft collaboration leaderboard from mindcraft-minecollab.github.io.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { guardModelSnapshot } from '../lib/boards/lb-w2-news-snapshot.ts';

const URL = 'https://mindcraft-minecollab.github.io/index.html';

const board: Leaderboard = {
  benchmark: 'minecollab',
  url: URL,
  feed: URL,
  terms: 'UC San Diego publishes this public MineCollab leaderboard table on GitHub Pages with no robots.txt restrictions. The repository license applies.',
  // Exact Llama checkpoints verified in the MineCollab paper (arXiv:2504.17950): LLaMA-70B-3.3-Instruct and llama3-8b-instruct.
  aliases: {
    'LLaMa-70B': 'llama-3-3-70b-instruct',
    'LLaMa-8B': 'llama-3-8b',
  },
  parts: {
    cooking: { name: 'Cooking', unit: 'score', note: 'Average task completion rate on multi-agent cooking tasks.' },
    crafting: { name: 'Crafting', unit: 'score', note: 'Average task completion rate on multi-agent crafting tasks.' },
    construction: { name: 'Construction', unit: 'score', note: 'Average blueprint edit-distance score on construction tasks.' },
  },

  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = tables(html).find((t) => t[0]?.some((c) => /cooking/i.test(c.text)) && t[0]?.some((c) => /crafting/i.test(c.text)));
    if (!tbl) throw new Error('MineCollab leaderboard table not found in page');

    const rows: LeaderboardRow[] = [];
    for (const tr of tbl.slice(1)) {
      if (tr.length < 6) continue;
      const rawModel = tr[1].text.trim();
      const score = num(tr[2].attrs['data-value'] ?? tr[2].text);
      if (!rawModel || score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cooking = num(tr[3].attrs['data-value'] ?? tr[3].text);
      const crafting = num(tr[4].attrs['data-value'] ?? tr[4].text);
      const construction = num(tr[5].attrs['data-value'] ?? tr[5].text);
      if (cooking !== undefined) metrics.cooking = cooking;
      if (crafting !== undefined) metrics.crafting = crafting;
      if (construction !== undefined) metrics.construction = construction;

      rows.push({
        model: guardModelSnapshot(rawModel),
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return rows;
  },
};

export default board;
