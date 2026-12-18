// LVOmniBench: Avg. is the reported percentage accuracy. Preserve audio/video modality settings and difficulty/reasoning breakdowns, removing commented-out affiliation markup from model names.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
const FEED = "https://kd-tao.github.io/LVOmniBench/";
const board: Leaderboard = {
  benchmark: "lvomnibench", parts: {
  Low: { name: 'Low', group: 'Difficulty' },
  Medium: { name: 'Medium', group: 'Difficulty' },
  High: { name: 'High', group: 'Difficulty' },
  Understanding: { name: 'Understanding', group: 'Task type' },
  Perception: { name: 'Perception', group: 'Task type' },
  Inference: { name: 'Inference', group: 'Task type' },
  Logical: { name: 'Logical', group: 'Task type' },
}, url: "https://kd-tao.github.io/LVOmniBench/", feed: FEED,
  terms: "Public official results, subject to the source repository license and host terms.",
  async fetch() {
    const source = await fetchText(FEED);
    const all = tables(source.replace(/<!--[\s\S]*?-->/g, "")).map(t => t.map(r => r.map(c => c.text)));
    const rows: LeaderboardRow[] = [];
    const targets = all.filter(t => t[0]?.includes('Modality') && t[0]?.includes('Avg.'));
    if (targets.length !== 1) throw new Error('Expected one LVOmniBench table');
    const [table] = targets;
    const parts = ['Low', 'Medium', 'High', 'Understanding', 'Perception', 'Inference', 'Logical'];
    // The first row has group names. The second row names the seven measurements.
    const grouped = table[0].join('|') === '#|Model|Modality|Difficulty|Task Type|Avg.';
    const flat = table[0].join('|') === ['#', 'Model', 'Modality', ...parts, 'Avg.'].join('|');
    if (!(flat || (grouped && table[1]?.join('|') === parts.join('|'))))
      throw new Error('LVOmniBench columns changed');
    const identities = new Set<string>();
    for (const r of table.slice(grouped ? 2 : 1)) {
      const values = r.slice(3).map(v => /^\d+(?:\.\d+)?%?$/.test(v) ? parseFloat(v) : NaN);
      const id = JSON.stringify(r.slice(1, 3));
      if (r.length !== 11 || !r[1] || !r[2] || identities.has(id) ||
          !values.every(v => Number.isFinite(v) && v >= 0 && v <= 100))
        throw new Error('Invalid or duplicate LVOmniBench row');
      identities.add(id);
      rows.push({ model: r[1], setting: r[2], score: values[7],
        metrics: Object.fromEntries(parts.map((part, i) => [part, values[i]])) });
    }
    if (rows.length < 13) throw new Error('Incomplete LVOmniBench table');
    return rows;
  },
};
// Undated family names do not identify a release. Keep these as unlisted source entries.
const fetchRows = board.fetch;
board.fetch = async () => (await fetchRows()).map(r => ({...r,
  model: !r.date && /^(?:gpt[- ]?4o|gpt[- ]?4|gpt[- ]?3\.5(?:[- ]turbo)?|gemini[- ]?(?:1\.5[- ](?:pro|flash)|2\.5[- ](?:pro|flash)|2\.0[- ]flash)|claude[- ]?3\.5[- ]?sonnet|deepseek[- ]v3)$/i.test(r.model) ? `${r.model} (snapshot unspecified)` : r.model,
}));
export default board;

