import { createHash } from 'node:crypto';
import { fetchText } from '../lib/util.ts';
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';

const root = 'https://scalelab-evolve.github.io/roborsibench.github.io/';
const url = root + 'leaderboard.html';
const feed = root + 'ui/exhibition.js';
const worlds = ['Kitchen', 'Biological Laboratory', 'Supermarket'];
const targets = ['B1', 'B2', 'B3', 'C1', 'C2'];
const tasks = worlds.flatMap((world, n) => targets.map((id) => ({ world, id, key: ['kitchen', 'lab', 'market'][n] + id })));
const agents = ['EmbodiedEvo', 'RPent'];
type Pair = [number, number];
type Target = { zero: Pair; transfer: Pair; direct: Pair | null };
type Grid = Record<string, Record<string, Target>>;

const parts: Record<string, BoardPart> = {};
for (const { world, id, key } of tasks) {
  parts[key] = { name: world + ' ' + id, group: 'Mean progress' };
  parts[key + 'SR'] = { name: world + ' ' + id, group: 'Success rate', unit: '%' };
}

function requireBoard(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('RoboRSIBench: ' + what);
}
function digest(text: string) {
  return createHash('sha256').update(text).digest('hex').slice(0, 20);
}
function valid(pair: Pair) {
  return Array.isArray(pair) && pair.length === 2 && pair.every(Number.isFinite) &&
    pair[0] >= 0 && pair[0] <= 100 && pair[1] >= 0 && pair[1] <= 1;
}

// The publisher computes both displayed columns from the literal in exhibition.js.
// Guard its structure separately from the changing values. Never run downloaded code.
export function roboRSIResults(page: string, catalog: string, script: string): LeaderboardRow[] {
  requireBoard(page.includes('Leaderboard — RoboRSIBench') && page.includes('src="tasks.js"') &&
    page.includes('src="ui/exhibition.js"'), 'unexpected leaderboard');
  requireBoard(digest(catalog.replace(/\r\n/g, '\n')) === '7c98fb0a2e751896e41a', 'changed tasks or agents');
  const blocks = [...script.matchAll(/var \w+=(\{"Supermarket\|A1":\{[^;]+\});var \w+=\["EmbodiedEvo","RPent"\]/g)];
  requireBoard(blocks.length === 1, 'missing or repeated result grid');
  const raw = blocks[0][1];
  // Includes the task order, both agent names, property order and all nulls.
  const shape = raw.replace(/(?<=[\[:,])(?:\d+(?:\.\d+)?|\.\d+)/g, '#');
  requireBoard(digest(shape) === '0a84277d3071b894363e', 'changed grid structure');
  const mean = script.match(/function Hl\(e,t,r\)\{[^}]+\}/g);
  requireBoard(mean?.length === 1 && digest(mean[0]) === 'c4174162517c64a6250f' &&
    script.includes('zero:"Zero-Shot",direct:"Direct Learning",transfer:"DAG Transfer"') &&
    script.includes('["Kitchen","Biological Laboratory","Supermarket"]') &&
    script.includes('Re.filter(p=>!p.startsWith("A"))') &&
    script.includes('i[0].toFixed(2)') && script.includes('(i[1]*100).toFixed(2)') &&
    script.includes('l[0]-Hl(i,a,"zero")[0]'), 'changed ranking rule');
  const grid: Grid = JSON.parse(raw.replace(/([{,])(EmbodiedEvo|RPent|seen|zero|direct|transfer):/g, '$1"$2":')
    .replace(/(?<=[,\[])(?=\.\d)/g, '0'));
  const round = (n: number) => Number(n.toFixed(2));
  const results: LeaderboardRow[] = [];
  for (const agent of agents) {
    // Each mode in the complete ranking includes exactly five B/C targets per world.
    // Direct Learning covers only Supermarket. Its separate table cites the snapshot.
    let baseline = 0;
    for (const mode of ['zero', 'transfer'] as const) {
      const metrics: Record<string, number> = {};
      let points = 0, success = 0;
      for (const { world, id, key } of tasks) {
        const result = grid[world + '|' + id][agent];
        requireBoard(valid(result[mode]) && (world === 'Supermarket' ? result.direct && valid(result.direct) :
          result.direct === null), 'invalid result at ' + world + ' ' + id);
        const [value, rate] = result[mode];
        metrics[key] = value;
        metrics[key + 'SR'] = round(100 * rate);
        points += value;
        success += rate;
      }
      const progress = points / tasks.length;
      metrics.success = round(success / tasks.length * 100);
      if (mode === 'zero') baseline = progress;
      else metrics.gain = round(progress - baseline);
      results.push({
        model: agent, harness: agent, setting: mode === 'zero' ? 'Zero-Shot' : 'DAG Transfer',
        link: url + '?mode=' + mode, score: round(progress), metrics,
      });
    }
  }
  return results;
}

const board: Leaderboard = {
  benchmark: 'roborsibench',
  url, feed,
  terms: 'The project publishes task results and the ranking formula in the script for its public leaderboard.',
  headline: 'The leaderboard ranks agents by mean progress across all 15 unseen targets. Zero-Shot starts without practice. DAG Transfer permits practice on prerequisite tasks only.',
  harnesses: 'system',
  parts,
  stats: {
    success: { name: 'Autonomous success rate', unit: '%', better: 'higher' },
    gain: { name: 'Progress gain over Zero-Shot in points', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const page = await fetchText(url);
    return roboRSIResults(page, await fetchText(root + 'tasks.js'), await fetchText(feed));
  },
};
export default board;
