// The Spatial Agent Index v2 ranks eligible geospatial agents by the text-only index. Axis Spatial also publishes component scores, a text-plus-vision index and resource use.
import type { Leaderboard } from "./types.ts";
import { fetchText } from "../lib/util.ts";
import { num, tables, text } from "../lib/html.ts";
const board: Leaderboard = {
  benchmark: "spatial-agent-index-2",
  harnesses: 'system',
  reference: ['Terminus-2'],
  url: "https://www.axisspatial.com/arena/agent-index",
  feed: "https://www.axisspatial.com/arena/agent-index",
  chart: {
    title: 'Spatial Agent Index v2 vs. cost per task',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Spatial Agent Index v2', unit: 'index', better: 'higher' },
    note: 'Axis Spatial reports the text-only ranking. Each entry identifies its reasoning level and harness.',
  },
  terms: "Axis Spatial permits reuse of scores and charts with credit and a link to the source page. https://www.axisspatial.com/arena/methodology/data-policy Its robots.txt allows the ranking page.",
  parts: {
    'Earth-Bench V2': 'Earth-Bench V2',
    GeoBenchX: 'GeoBenchX',
    'GS-QA2': 'GS-QA2',
    'Vision agents': 'Vision agents',
  },
  stats: {
    textOnly: { name: 'Text-only index', unit: 'index', better: 'higher' },
    textAndVision: { name: 'Text-and-vision index', unit: 'index', better: 'higher' },
    turns: { name: 'Turns', unit: 'count', better: 'lower' },
  },
  aliases: {
    'Nemotron 3.5 Super VL 120B':'nemotron-3-5-super-vl',
    'Nemotron 3 Nano Omni 30B':'nemotron-3-nano-omni-30b-a3b',
    'Nemotron 3.5 Lightning 30B':'nemotron-3-5-lightning-30b-a3b',
  },
  async fetch() {
    // The publisher reuses this URL across editions. Keep the last good rows if the edition changes.
    const html = (await fetchText(this.url)).replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
    const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/gi)];
    if (headings.length !== 1 || text(headings[0][1]) !== 'Spatial Agent Index v2') throw new Error('Unexpected Axis Spatial edition');
    const all = tables(html);
    const find = (last:string) => all.find(t=>t[0]?.length===3 && t[0][1].text==='Developer' && t[0][2].text===last);
    const rank = find('Spatial Agent Index'), cost = find('Cost per task'), tokens = find('Output tokens per task'), turns = find('Turns');
    const split = all.find(t=>t[0]?.[1]?.text==='Earth-Bench V2' && t[0].at(-1)?.text==='Spatial Agent Index: Text + vision');
    if (!rank || rank.length<93 || !cost || !tokens || !turns || !split) throw new Error('Missing Spatial Agent Index tables');
    // The component table also includes numeric results that Axis explicitly excludes from the ranking.
    const hrefOf = (r: typeof split[number]) => r[0].html.match(/href="([^"]+)"/)?.[1];
    const eligibility = (column: string) => {
      const table = all.find(t => t.length === split.length && t[0]?.map(c => c.text).join('|') ===
        'Model|Spatial Agent Index|' + column + '|On the Pareto line');
      if (!table) throw new Error('Missing Axis Spatial eligibility table');
      const eligible = new Map<string, typeof split[number]>();
      for (const row of table.slice(1)) {
        const status = row[3]?.text;
        if (status === 'Not plotted: not yet ranked') continue;
        const href = hrefOf(row);
        if (!href || !['Yes', 'No', 'No data'].includes(status) || eligible.has(href))
          throw new Error('Invalid Axis Spatial eligibility row');
        eligible.set(href, row);
      }
      if (eligible.size !== rank.length - 1) throw new Error('Inconsistent Axis Spatial eligibility count');
      return eligible;
    };
    const byCost = eligibility('Cost per task (USD)'), byTokens = eligibility('Output tokens per task');
    const seen = new Set<string>();
    const parts = split[0].slice(1,5).map(c=>c.text);
    return rank.slice(1).map(r=>{
      const name = r[0].text;
      const match = name.match(/^(.+) \(([^()]+)\), (.+)$/);
      const row = split.find(x=>x[0].text===name);
      const resource = (t:typeof rank) => t.find(x=>x[0].text===name)?.[2].text || '';
      const count=resource(tokens);
      const score=num(r[2].text);
      if (!match || !row || score===undefined || !count) throw new Error('Missing Spatial Agent Index result for '+name);
      const metrics:Record<string,number> = {};
      for(const [i,key] of [...parts,'textOnly','textAndVision'].entries()){const v=num(row[i+1].text); if(v!==undefined) metrics[key]=v;}
      const nTurns = num(resource(turns)); if(nTurns!==undefined) metrics.turns=nTurns;
      const href = hrefOf(r);
      if (!href || seen.has(href) || hrefOf(row) !== href || metrics.textOnly !== score ||
          [byCost.get(href), byTokens.get(href)].some(t => !t || t[0].text !== name || num(t[1].text) !== score))
        throw new Error('Inconsistent ranked Axis Spatial entry for ' + name);
      seen.add(href);
      return {model:match[1],setting:match[2],harness:match[3],score,cost:num(resource(cost)),tokens:num(count)===undefined?undefined:num(count)!*(count.endsWith('k')?1000:1),link:href?new URL(href,this.url).href:undefined,metrics};
    });
  },
};
export default board;
