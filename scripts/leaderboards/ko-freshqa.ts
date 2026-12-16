import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://huggingface.co/spaces/upstage/ko-freshqa-leaderboard';
const feed = 'https://upstage-ko-freshqa-leaderboard.hf.space/config';
const columns = [
  ['fast', 'Fast-changing', 'Fast-changing facts'],
  ['slow', 'Slow-changing', 'Slow-changing facts'],
  ['never', 'Never-changing', 'Never-changing facts'],
  ['valid', 'Valid Premise', 'Valid premise'],
  ['false', 'False Premise', 'False premise'],
  ['validOne', 'VP One-hop', 'Valid premise, one hop'],
  ['validMulti', 'VP Multi-hop', 'Valid premise, multiple hops'],
  ['falseOne', 'FP One-hop', 'False premise, one hop'],
  ['falseMulti', 'FP Multi-hop', 'False premise, multiple hops'],
  ['politics', 'Politics', 'Politics'],
  ['sports', 'Sports', 'Sports'],
  ['entertainment', 'Entertainment', 'Entertainment'],
  ['weather', 'Weather', 'Weather'],
  ['world', 'World', 'World'],
  ['economy', 'Economy', 'Economy'],
  ['society', 'Society', 'Society'],
  ['itScience', 'IT/Science', 'IT and science'],
  ['lifeCulture', 'Life/Culture', 'Life and culture'],
  ['unknown', 'Unknown', 'Unknown domain'],
] as const;
const headers = ['Rank', 'ID', 'Submitted', 'Model', 'Description', 'Accuracy', ...columns.map(c => c[1])];
type Mode = 'Relaxed' | 'Strict';
const modes: Mode[] = ['Relaxed', 'Strict'];
const part = (mode: Mode, key: string) => mode === 'Relaxed' ? key : 'strict' + key[0].toUpperCase() + key.slice(1);
type Component = { id: number; type: string; props: { value?: unknown; elem_classes?: string[] } };
type Node = { id: number; children?: Node[] };
type Config = { space_id: string; layout: Node; components: Component[] };
type Entry = { rank: number; submitted: string; model: string; description: string; scores: number[] };

function entries(value: unknown): Map<string, Entry> {
  const frame = value as { headers: unknown; data: unknown[] };
  if (JSON.stringify(frame?.headers) !== JSON.stringify(headers) || !Array.isArray(frame.data) || frame.data.length < 37)
    throw new Error('Ko-FreshQA table changed or incomplete');
  const result = new Map<string, Entry>();
  const ranks = new Set<number>();
  const medals = ['🥇', '🥈', '🥉'];
  for (const row of frame.data) {
    if (!Array.isArray(row) || row.length !== headers.length) throw new Error('Ko-FreshQA row width changed');
    const [place, id, submitted, model, description, ...scores] = row;
    const rank = medals.includes(place) ? medals.indexOf(place) + 1 : typeof place === 'string' && /^[1-9]\d*$/.test(place) ? Number(place) : 0;
    if (!rank || rank > frame.data.length || ranks.has(rank)) throw new Error('Ko-FreshQA rank changed');
    ranks.add(rank);
    if (typeof submitted !== 'string' || !/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(submitted))
      throw new Error('Ko-FreshQA timestamp format changed');
    const stamp = submitted.replace(' ', 'T') + '.000Z';
    const parsed = new Date(stamp);
    if (!Number.isFinite(parsed.valueOf()) || parsed.toISOString() !== stamp)
      throw new Error('Invalid Ko-FreshQA timestamp');
    if (typeof id !== 'string' || !id.trim() || typeof model !== 'string' || !model.trim() || typeof description !== 'string')
      throw new Error('Ko-FreshQA submission metadata changed');
    if ([model, description].some(text => text.toLowerCase().includes(id.trim().toLowerCase())))
      throw new Error('Ko-FreshQA submission includes its account identifier');
    if (scores.some(n => typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > 100))
      throw new Error('Invalid Ko-FreshQA accuracy');
    // The two tables sort independently. Keep the account ID inside the join key only.
    const key = JSON.stringify([id, submitted, model, description]);
    if (result.has(key)) throw new Error('Repeated Ko-FreshQA submission');
    result.set(key, { rank, submitted, model, description, scores });
  }
  const ranked = [...result.values()].sort((a, b) => a.rank - b.rank);
  if (ranked.some((v, i) => i && ranked[i - 1].scores[0] < v.scores[0]))
    throw new Error('Ko-FreshQA rank does not match accuracy');
  return result;
}

function read(config: Config): LeaderboardRow[] {
  if (config?.space_id !== 'upstage/ko-freshqa-leaderboard' || !Array.isArray(config.components))
    throw new Error('Unexpected Ko-FreshQA Space');
  const components = new Map(config.components.map(c => [c.id, c]));
  if (components.size !== config.components.length) throw new Error('Repeated Ko-FreshQA component');
  // The Space also has two dataset previews. Only use a table paired with its own grading label.
  const frames = config.components.filter(c => c.type === 'dataframe' && c.props.elem_classes?.includes('leaderboard-table'));
  if (frames.length !== 2) throw new Error('Unexpected Ko-FreshQA table count');
  const groups = new Map<Mode, Map<string, Entry>>();
  const used = new Set<number>();
  function visit(node: Node) {
    const children = node.children ?? [];
    const parent = components.get(node.id);
    if (parent?.type === 'column' && parent.props.elem_classes?.includes('leaderboard-group')) {
      const table = components.get(children[1]?.id);
      if (table && frames.includes(table)) {
        const heading = components.get(children[0].id);
        const label = heading?.props.value;
        const mode = label === '### 🟢 Relaxed Evaluation' ? 'Relaxed' : label === '### 🔴 Strict Evaluation' ? 'Strict' : null;
        if (children.length !== 2 || heading?.type !== 'markdown' || !mode || groups.has(mode))
          throw new Error('Ko-FreshQA grading labels changed');
        if (used.has(table.id)) throw new Error('Reused Ko-FreshQA table');
        used.add(table.id);
        groups.set(mode, entries(table.props.value));
      }
    }
    for (const child of children) visit(child);
  }
  visit(config.layout);
  const relaxed = groups.get('Relaxed');
  const strict = groups.get('Strict');
  if (!relaxed || !strict || relaxed.size !== strict.size) throw new Error('Incomplete Ko-FreshQA modes');
  const rows: LeaderboardRow[] = [];
  for (const [key, run] of relaxed) {
    const other = strict.get(key);
    if (!other) throw new Error('Ko-FreshQA submission identity differs between modes');
    const metrics: Record<string, number> = { relaxedRank: run.rank, strictRank: other.rank, strict: other.scores[0] };
    columns.forEach(([key], i) => {
      metrics[part('Relaxed', key)] = run.scores[i + 1];
      metrics[part('Strict', key)] = other.scores[i + 1];
    });
    rows.push({
      model: run.model,
      date: run.submitted.slice(0, 10),
      ...(run.description ? { setting: run.description } : {}),
      score: run.scores[0],
      metrics,
    });
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'ko-freshqa', url, feed,
  terms: 'Upstage publishes aggregate submissions in the public Space. Its README states separate licenses for code and questions, with no separate license for rankings. ' + url + '/blob/main/README.md',
  headline: 'The Almanac shows Relaxed accuracy first, as Upstage does. Strict accuracy also requires every detail to be correct and current.',
  aliases: { 'Perplexity sonar-pro': 'sonar-pro' },
  parts: Object.fromEntries(modes.flatMap(group => columns.map(([key, , name]) => [part(group, key), { name, group }]))),
  stats: {
    strict: { name: 'Strict accuracy', unit: '%', better: 'higher' },
    relaxedRank: { name: 'Relaxed rank', unit: 'count', better: 'lower' },
    strictRank: { name: 'Strict rank', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const text = await fetchText(feed);
    let config: Config;
    try { config = JSON.parse(text); }
    catch { throw new Error('Invalid Ko-FreshQA configuration'); }
    return read(config);
  },
};
export default board;
