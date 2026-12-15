// Axis Spatial ranks geospatial models by a published weighted index. Its static tables give separate
// text-only and text-plus-vision rankings at each model's best eligible effort, plus cost per agent task.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables, text } from '../lib/html.ts';
const feed = "https://www.axisspatial.com/arena/intelligence-index";
const board: Leaderboard = {
  benchmark: 'spatial-intelligence-index-2',
  url: "https://www.axisspatial.com/arena/intelligence-index",
  feed,
  chart: {
    title: 'Spatial Intelligence Index v2 vs. cost per agent task',
    x: { key: 'cost', label: 'Cost per agent task', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Spatial Intelligence Index v2', unit: 'index', better: 'higher' },
    note: 'Axis Spatial reports separate rankings for text only and text with vision. Compare entries within the same ranking.',
  },
  terms: "Axis Spatial permits reuse of scores and charts with credit and a link. Its robots.txt permits the public index page. https://www.axisspatial.com/arena/methodology/data-policy",
  aliases: { 'Nemotron 3.5 Super VL 120B': 'nemotron-3-5-super-vl', 'Nemotron 3 Nano Omni 30B': 'nemotron-3-nano-omni-30b-a3b',
    'Nemotron 3.5 Lightning 30B': 'nemotron-3-5-lightning-30b-a3b', 'Muse Glimmer 30B': 'muse-glimmer' },
  stats: {
    outputTokensPerAgentTask: {
      name: 'Output tokens per agent task', unit: 'tokens', better: 'lower',
      note: 'The text-only chart reports thousands of tokens, including reasoning, rounded by Axis Spatial.',
    },
    estimatedMinutes: {
      name: 'Estimated minutes per agent task', unit: 'minutes', better: 'lower',
      note: 'Axis Spatial assumes 100 output tokens per second and adds command time for text-only runs.',
    },
  },
  async fetch() {
    // The publisher reuses this URL across editions. Keep the last good rows if the edition changes.
    const html = (await fetchText(feed)).replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
    const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/gi)];
    if (headings.length !== 1 || text(headings[0][1]) !== 'Spatial Intelligence Index v2') throw new Error('Unexpected Axis Spatial edition');
    const all = tables(html);
    const rankings = all.filter(t => t[0][0].text === 'Rank' && t[0][3]?.text === 'Index');
    const costs = all.filter(t => t[0][2]?.text === 'Cost per agent task (USD)');
    if (rankings.length < 3 || rankings.length !== costs.length) throw new Error('Missing index tables');
    const key = (html: string) => html.match(/href="([^"]+)"/)?.[1];
    // The speed and token charts cover only the text ranking. Join by model and effort URL.
    function resources(label: string, second: string, columns: number) {
      const candidates = all.filter(t => t[0].length === columns && t[0][0].text === 'Model' &&
        t[0][1].text === second && t[0][2].text === label && t.length === rankings[0].length);
      if (candidates.length !== 1) throw new Error('Missing or ambiguous Axis Spatial table: ' + label);
      const byModel = new Map(candidates[0].slice(1).map(r => [key(r[0].html), r]));
      if (byModel.has(undefined) || byModel.size !== candidates[0].length - 1)
        throw new Error('Duplicate or missing Axis Spatial resource URL: ' + label);
      return byModel;
    }
    const tokenLabel = 'Output tokens per agent task';
    const tokens = resources(tokenLabel, 'Developer', 3);
    const comparison = resources(tokenLabel, 'Spatial Intelligence Index', 4);
    const speed = resources('Time per task (min)', 'Developer', 3);
    const rows: LeaderboardRow[] = [];
    board.parts = {};
    // Tables 1 and 3 (when present) repeat the open-weight subsets of tables 0 (text-only) and 2 (text + vision).
    for (const i of [0, 2]) {
      const table = rankings[i], vision = i === 2;
      const parts = table[0].slice(4).map(c => c.text.replace(/ \(\d+\/\d+\)$/, ''));
      if (table.length < (vision ? 15 : 41) || vision !== parts.includes('Vision')) throw new Error('Incomplete index ranking');
      const costTable = new Map(costs[i].slice(1).map(r => [key(r[0].html), r]));
      if (costTable.size !== costs[i].length - 1 || costTable.size !== table.length - 1)
        throw new Error('Inconsistent index resource count');
      for (const r of table.slice(1)) {
        const href = key(r[1].html), model = text(r[1].html.split('</a>')[0]).match(/^(.+) \(([^()]+)\)$/);
        const score = num(r[3].text), resource = costTable.get(href);
        if (!href || !model || score === undefined || !resource || num(resource[1].text) !== score) throw new Error('Inconsistent index entry');
        costTable.delete(href);
        const metrics: Record<string, number> = {};
        if (!vision) {
          const usage = tokens.get(href), pair = comparison.get(href), time = speed.get(href);
          const count = usage?.[2].text.match(/^(\d+(?:\.\d+)?)k$/);
          const minutes = time?.[2].text.match(/^(\d+(?:\.\d+)?) min$/);
          if (!usage || !pair || !time || !count || !minutes || pair[2].text !== usage[2].text ||
              num(pair[1].text) !== score || usage[1].text !== r[2].text || time[1].text !== r[2].text)
            throw new Error('Inconsistent Axis Spatial text-only resources for ' + href);
          metrics.outputTokensPerAgentTask = Number(count[1]) * 1000;
          metrics.estimatedMinutes = Number(minutes[1]);
        }
        for (const [j, part] of parts.entries()) {
          const value = num(r[j + 4].text);
          if (value === undefined) throw new Error('Missing index component');
          metrics[part] = value;
          board.parts[part] = part;
        }
        rows.push({ model: model[1], setting: (vision ? 'Text + vision' : 'Text only') + ', ' + model[2],
          open: r[1].text.includes('Open weights'), score, link: new URL(href, feed).href, metrics, cost: num(resource[2].text) });
      }
    }
    return rows;
  },
};
export default board;
