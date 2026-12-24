// Million compares games in blind pairs. Einsia's Frontier3DBench uses a different test and scale.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const page = 'https://www.frontier-3d.com/';
// The publisher supplies neither a stable model ID nor a run date. Review additions or removals
// before assigning model credit, even if the total number of ratings has not changed.
const roster = new Set([
  'Opus 5.6', 'GPT-6.3 Astra', 'Fable 5.2', 'Opus 5.5', 'Gemini 4 Neon', 'DeepSeek V4.1 Flash 1214',
  'Kimi K3.1 Pro', 'Qwen 4 Max', 'Muse Wonder 1.0', 'Grok 4.7', 'GLM-5.4',
]);

function ranking(html: string, detailed: boolean) {
  const label = 'Elo rankings' + (detailed ? ' with average inference cost and build time per project' : '');
  const matches = [...html.matchAll(/<table\b[^>]*aria-label="([^"]+)"[^>]*>[\s\S]*?<\/table>/g)].filter(m => m[1] === label);
  if (matches.length !== 1) throw new Error('Review Frontier3D ranking table or units');
  const [header, ...rows] = tables(matches[0][0])[0];
  if (header?.map(c => c.text).join('|') !== (detailed ? 'Model|Elo|Cost|Time' : 'Model|Elo') ||
      rows.length !== roster.size || matches[0][0].match(/<tr\b/g)?.length !== rows.length + 1)
    throw new Error('Review Frontier3D ranking columns or model count');
  const seen = new Set<string>();
  let prior = Infinity;
  return rows.map((cells, i) => {
    const label = /^(\d+) (.+)$/.exec(cells[0]?.text);
    const elo = /^([1-9]\d{0,2}(?:,\d{3})?) \+ (\d{1,5}) \/− (\d{1,5}) at 95% confidence$/.exec(cells[2]?.text);
    if (cells.length !== (detailed ? 5 : 3) || cells[1].attrs['aria-hidden'] !== 'true' || cells[1].text ||
        !label || Number(label[1]) !== i + 1 || !roster.has(label[2]) || seen.has(label[2]) || !elo)
      throw new Error('Invalid Frontier3D model, rank or 95% interval');
    const model = label[2], score = Number(elo[1].replace(',', ''));
    if (score > prior) throw new Error('Unexpected Frontier3D Elo order');
    prior = score;
    seen.add(model);
    const result = { model, score, upper: Number(elo[2]), lower: -Number(elo[3]) };
    if (!detailed) return result;
    const cost = /^\$ (\d{1,6}\.\d{2})$/.exec(cells[3].text);
    const time = /^(\d{1,6}) min$/.exec(cells[4].text);
    if (!cost || !time || Number(cost[1]) <= 0 || Number(time[1]) <= 0)
      throw new Error('Invalid Frontier3D cost or build time');
    return { ...result, cost: Number(cost[1]), minutes: Number(time[1]) };
  });
}

export function millionRows(source: string): LeaderboardRow[] {
  const html = source.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  const sections = html.split('<section id="results" aria-label="Frontier3D report">');
  if (sections.length !== 2) throw new Error('Missing or duplicate Million Frontier3D report');
  const summary = ranking(sections[0], false);
  return ranking(sections[1], true).map((result, i) => {
    const { model, score, upper, lower } = result;
    const other = summary[i];
    if (!('minutes' in result) || model !== other.model || score !== other.score || upper !== other.upper || lower !== other.lower)
      throw new Error('Frontier3D overview and report disagree');
    // Preserve the signed Elo offsets for export. The ci95_ prefix keeps uncertainty out of rankings.
    return { model, score, cost: result.cost, low: score + lower, high: score + upper,
      metrics: { ci95_upper_offset: upper, ci95_lower_offset: lower, buildMinutes: result.minutes },
      preserveSourceNumbers: true, preserveCostPrecision: true };
  });
}

const board: Leaderboard = {
  aliases: { 'Opus 5.6': 'claude-opus-5-6' },
  benchmark: 'frontier3d-million', url: page + '#results', feed: page,
  terms: 'Million allows public reads in robots.txt. The report credits Million Software Inc. and lists no separate results license.',
  headline: 'Million reports Elo ratings from blind game comparisons. The 95% confidence limits use the signed offsets shown in the report.',
  stats: {
    buildMinutes: { name: 'Mean build time per project', unit: 'minutes', better: 'lower' },
    cost: { name: 'Mean inference cost per project', unit: 'usd', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    return millionRows(await fetchText(page, { redirect: 'error' }));
  },
};
export default board;
