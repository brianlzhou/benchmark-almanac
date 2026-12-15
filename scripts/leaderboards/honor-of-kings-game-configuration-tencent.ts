// Honor of Kings game configuration evaluation (Tencent): accuracy on 20 game configuration tasks
// reported in the Tencent Hy4 release blog via the public Hunyuan blog API.
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PAGE = 'https://hunyuan.tencent.com/research/hy4';
const API = 'https://api.hunyuan.tencent.com/api/blog/publicList';

interface BlogItem {
  id: number;
  title?: string;
  content?: string;
}

const board: Leaderboard = {
  benchmark: 'honor-of-kings-game-configuration-tencent',
  static: 'paper',
  url: PAGE,
  feed: `${API} (Tencent Hy4 blog id 100129, Honor of Kings evaluation quote)`,
  headline: 'Configuration accuracy on 20 Honor of Kings game configuration tasks on the automated platform.',
  terms: 'Public Tencent Hunyuan research blog. Benchmark Almanac credits Tencent and links the source.',
  aliases: {
    'Hy4 preview': 'tencent-hy4-preview',
    'Hy4': 'tencent-hy4',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'accept-language': 'en' },
      body: JSON.stringify({ page: 1, pageSize: 50 }),
    });
    if (!res.ok) throw new Error(`Hunyuan blog API HTTP ${res.status}`);
    const data = (await res.json()) as { data?: { list?: BlogItem[] } };
    const post = data.data?.list?.find((item) => item.id === 100129);
    if (!post?.content) throw new Error('Tencent Hy4 blog post (id 100129) missing from API');
    const m = post.content.match(
      /20 game configuration tasks,\s*Hy4 improved accuracy from\s*(\d+(?:\.\d+)?)%\s*to\s*(\d+(?:\.\d+)?)%,\s*reaching\s*(\d+(?:\.\d+)?)%\s*after the agent[’']s own verification and self-repair/i,
    );
    if (!m) throw new Error('Honor of Kings game configuration scores missing from Hy4 blog');
    return [
      { model: 'Hy4 preview', score: Number(m[1]) },
      { model: 'Hy4', score: Number(m[2]) },
      { model: 'Hy4', setting: 'With verification and self-repair', score: Number(m[3]) },
    ];
  },
};

export default board;
