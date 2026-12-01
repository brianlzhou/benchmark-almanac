// GeoAgentBench (Axis Spatial): geospatial agent tasks evaluated across models and agent harnesses.
// Reads the static HTML score, cost, time and token panels on the evaluation page, joined by data-model.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text as decodeEntities } from '../lib/html.ts';

const PAGE = 'https://www.axisspatial.com/arena/evaluations/geoagentbench';

function panelSlice(html: string, id: string): string {
  const start = html.indexOf(`id="${id}"`);
  if (start < 0) throw new Error(`GeoAgentBench panel missing: ${id}`);
  const end = html.indexOf('<div class="tab-panel"', start + 10);
  return html.slice(start, end > 0 ? end : start + 250000);
}

interface BarData {
  id: string;
  name: string;
  harness?: string;
  value: number;
}

function parseBars(slice: string): Map<string, BarData> {
  const out = new Map<string, BarData>();
  for (const m of slice.matchAll(/<g\s+class="bar"\s+([^>]+)>/g)) {
    const attrs = m[1];
    const get = (k: string) => {
      const hit = attrs.match(new RegExp(`${k}="([^"]*)"`));
      return hit ? decodeEntities(hit[1]) : undefined;
    };
    const id = get('data-model');
    const name = get('data-name');
    const val = Number(get('data-value'));
    if (!id || !name || !Number.isFinite(val)) continue;
    out.set(id, { id, name, harness: get('data-harness'), value: val });
  }
  return out;
}

function parseTokenNum(cell: string): number | undefined {
  const s = cell.trim();
  if (!s || /no data/i.test(s)) return undefined;
  const m = s.match(/^([\d.]+)\s*([kKmM])?$/);
  if (!m) return undefined;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return undefined;
  if (m[2] === 'k' || m[2] === 'K') return Math.round(n * 1e3);
  if (m[2] === 'm' || m[2] === 'M') return Math.round(n * 1e6);
  return Math.round(n);
}

function parseOutputTokens(slice: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const m of slice.matchAll(/<tr\s+data-model="([^"]+)">([\s\S]*?)<\/tr>/g)) {
    const id = decodeEntities(m[1]);
    const tds = [...m[2].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => decodeEntities(x[1].replace(/<[^>]+>/g, '')).trim());
    // Columns after Model <th>: Developer, Uncached input, Cached input, Output (reasoning included), Total
    const output = tds[3] ? parseTokenNum(tds[3]) : undefined;
    if (output !== undefined && output > 0) out.set(id, output);
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'geoagentbench',
  url: PAGE,
  feed: PAGE,
  terms: 'Axis Spatial permits score reuse with credit, page URL and access date under its data policy; robots.txt allows the evaluation page.',
  harnesses: 'system',
  reference: ['Terminus-2'],
  aliases: {
    'Nemotron 3.5 Super VL 120B': 'nemotron-3-5-super-vl',
    'Nemotron 3 Nano Omni 30B': 'nemotron-3-nano-omni-30b-a3b',
    'Nemotron 3.5 Lightning 30B': 'nemotron-3-5-lightning-30b-a3b',
  },
  stats: {
    timeMinutes: { name: 'Time per task', unit: 'minutes', better: 'lower' },
    totalTokens: { name: 'Total tokens per task', unit: 'tokens', better: 'lower' },
  },
  chart: {
    title: 'Score vs. cost per task',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'GeoAgentBench score', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const scores = parseBars(panelSlice(html, 'geoagentbench-score-all'));
    const costs = parseBars(panelSlice(html, 'geoagentbench-cost-all'));
    const times = parseBars(panelSlice(html, 'geoagentbench-time-all'));
    const tokensSlice = panelSlice(html, 'geoagentbench-tokens-all');
    const totalTokens = parseBars(tokensSlice);
    const outputTokens = parseOutputTokens(tokensSlice);

    if (scores.size < 30) throw new Error(`GeoAgentBench: only ${scores.size} score rows`);

    const rows: LeaderboardRow[] = [];
    for (const [id, s] of scores) {
      let model = s.name;
      if (s.harness && model.endsWith(`, ${s.harness}`)) {
        model = model.slice(0, -s.harness.length - 2).trim();
      }
      let setting: string | undefined;
      const eff = model.match(/\s+\(([^()]+)\)$/);
      if (eff && /^(low|medium|high|xhigh|max|minimal|reasoning|always on|none|off)$/i.test(eff[1])) {
        setting = eff[1].toLowerCase();
        model = model.slice(0, eff.index).trim();
      }
      model = model.replace(/\s+\(preview\)$/i, '').trim();
      const metrics: Record<string, number> = {};
      const time = times.get(id)?.value;
      if (time !== undefined && time > 0) metrics.timeMinutes = Number(time.toFixed(2));
      const totTok = totalTokens.get(id)?.value;
      if (totTok !== undefined && totTok > 0) metrics.totalTokens = Math.round(totTok);
      const rawCost = costs.get(id)?.value;
      const cost = rawCost !== undefined && rawCost > 0 ? rawCost : undefined;
      rows.push({
        model,
        score: s.value,
        setting,
        harness: s.harness || undefined,
        cost,
        tokens: outputTokens.get(id),
        link: `https://www.axisspatial.com/arena/models/${id}`,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return rows;
  },
};

export default board;
