import { createHash } from 'node:crypto';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { simulationHarness } from './simulation-harness.ts';

// The public results page loads both files. The paper defines five tiers and no
// aggregate over all 100 levels. Never promote either panel into a ranking.
export const escapePage = 'https://fudancvl.github.io/robotics/roboescape/';
const scriptPath = 'static/site.js?v=20261201p';
export const escapeScript = escapePage + scriptPath;
export const escapeOutcomes = escapePage + 'static/outcomes.json';
type Board = { rows: ([string] | [string, string, number | null])[] };
type Outcome = { name: string; n: number; ends: number[]; incidents: number[] };
type Panel = { levels: number; stuck: number; models: Outcome[] };
type Tier = [string, string, [string, number][]];
const deepseek = 'DeepSeek-V4.1-Flash';
const claude = 'Claude Opus 5.5';

function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('RoboEscape (FudanCVL) changed ' + what);
}

function literals(page: string, js: string) {
  const tags = page.match(/<script\b[^>]*>/gi);
  check(tags?.length === 1 && tags[0] === '<script src="' + scriptPath + '">' &&
    page.includes('<title>RoboEscape: Generating Verifiable Escape Rooms for Long-Horizon Robot-Use Agents</title>') &&
    page.includes('One attempt per level, with motor tools and a sandboxed shell.') &&
    page.includes('id="boardSeg"><button data-set="main" class="is-active">MULTI-ROOM · 80</button><button data-set="basic">BASIC · 20</button>'),
    'project, panels or script');
  const start = js.indexOf('const BOARD = ');
  check(start !== -1 && js.lastIndexOf('const BOARD = ') === start, 'board declaration');
  const results = js.slice(start).replaceAll('\r\n', '\n');
  // Mask only the 16 success counts, 15 percentages and 17 tier counts. The
  // digest retains the model roster, harnesses, denominators, legends, nulls,
  // rendering units and outcomes path. Never evaluate a downloaded script.
  const shape = results.replace(/(?<='|\s)\d+(?=\/(?:20|80)')/g, '#').replace(/(?<=', )\d+(?=\])/g, '#');
  check(createHash('sha256').update(shape).digest('hex') ===
    'a037ea92221daa86ece728015959627ce8c680c76fe4f534ee41c57e79c2560e', 'results layout or protocol');
  function literal(name: string) {
    const block = results.split('const ' + name + ' = ')[1].split(';')[0];
    return JSON.parse(block.replaceAll("'", '"').replace(/\b(main|basic|note|rows):/g, '"$1":')
      .replace(/,(?=\s*[\]}])/g, ''));
  }
  return { board: literal('BOARD') as Record<'main' | 'basic', Board>, tiers: literal('TIER_RESULTS') as Tier[] };
}

const countColumns: MeasureColumn[] = [
  ['Attempts', 'scored attempts'], ['Escaped', 'successful escapes'], ['Stranded', 'terminal states with no escape plan'],
  ['Needed item on floor', 'attempts requiring a dropped item'], ['Budget exhausted', 'attempts ending through budget exhaustion'],
  ['Model ended', 'attempts ended by the model'], ['Item on floor', 'attempts with a floor drop'],
  ['Outside plan', 'attempts with operations outside the reference plan'], ['Door bypass', 'attempts with an invalid door crossing'],
  ['Base stuck', 'attempts meeting the stuck-base threshold'],
].map(([name, what]) => ({ name, definition: 'Count of ' + what + '.', unit: 'count', better: null, kind: 'stat' }));

export function escapeTables(page: string, js: string, json: string, retrieved: string,
  resolve: (label: string) => string | undefined): MeasureTable[] {
  const { board, tiers } = literals(page, js);
  const data = JSON.parse(json) as Record<'main' | 'basic', Panel>;
  // The maker publishes compact JSON. A duplicate key would disappear in a round trip.
  check(JSON.stringify(data) === json.trim() && Object.keys(data).join() === 'main,basic', 'outcomes format');
  const rates = new Map<string, number[]>();
  const counts = new Map<string, number[]>();
  const harnesses = new Map<string, string>();
  const tables: MeasureTable[] = [];
  const valid = (x: number, n: number) => Number.isInteger(x) && x >= 0 && x <= n;
  for (const [i, , rows] of tiers) {
    for (const [label, successes] of rows) {
      const name = label === 'DeepSeek-V4.1' ? deepseek : label;
      check(valid(successes, 20), i + ' escapes');
      const prior = counts.get(name) ?? [];
      prior.push(successes);
      counts.set(name, prior);
    }
  }

  for (const key of ['main', 'basic'] as const) {
    const main = key === 'main', levels = main ? 80 : 20;
    const group = data[key];
    check(group.levels === levels && group.stuck === (main ? 5 : 1) && Object.keys(group).join() === 'levels,stuck,models' &&
      Array.isArray(group.models) && group.models.length === (main ? 4 : 11), key + ' coverage');
    const expected = new Map<string, number>();
    let harness = '';
    for (const row of board[key].rows) {
      if (row.length === 1) { harness = row[0].replace(/ harness$/, ''); continue; }
      const [name, fraction, percent] = row;
      const n = Number(fraction.replace(/^Easy /, '').split('/')[0]);
      check(harness && (!harnesses.has(name) || harnesses.get(name) === harness), 'harness');
      harnesses.set(name, harness);
      if (percent === null) {
        check(main && name === claude && n === counts.get(name)?.[0], 'Easy-only run');
        continue;
      }
      check(valid(n, levels) && valid(percent, 100) && Math.abs(percent - 100 * n / levels) <= 0.5 &&
        fraction === n + '/' + levels, 'escape rate');
      if (main) check(counts.get(name)?.reduce((a, b) => a + b, 0) === n, 'tier totals');
      expected.set(name, n);
      const pair = rates.get(name) ?? [];
      pair[main ? 1 : 0] = percent;
      rates.set(name, pair);
    }
    const rows: MeasureRow[] = group.models.map(({ name, n, ends, incidents, ...other }) => {
      check(!Object.keys(other).length && n === levels && Array.isArray(ends) && Array.isArray(incidents) &&
        ends.length === 5 && incidents.length === 4 && [...ends, ...incidents].every(x => valid(x, n)) &&
        ends.reduce((a, b) => a + b, 0) === n && ends[0] === expected.get(name) && expected.delete(name), 'outcome counts');
      // Section 4 specifies the serving method and DeepSeek's mixed effort.
      const effort = name !== deepseek ? 'medium' : main ? 'high, first 15 at medium' : 'high';
      const serving = name === 'Qwen3.8-27B' ? 'Self-hosted' : 'API';
      const harness = harnesses.get(name);
      const harnessId = simulationHarness('roboescape-fudan', harness);
      const setting = [harness, serving, effort].join(' · ');
      const model = resolve(name);
      return { label: name, ...(model ? { model } : {}), setting, harnessId, values: [n, ...ends, ...incidents] };
    });
    check(expected.size === 0, 'missing outcomes');
    const threshold = main ? 'five consecutive near-stationary commands on the 80 multi-room levels.' :
      'one near-stationary command on the 20 Basic levels.';
    tables.push({
      key: 'outcomes-' + key, title: (main ? 'Multi-room' : 'Basic') + ' outcomes and incidents', source: escapeOutcomes,
      locator: 'Project results, ' + key + '.models, using ENDS and INC from site.js', retrieved,
      condition: 'The first five outcomes are mutually exclusive. An attempt can have multiple physical incidents. The stuck threshold is ' + threshold,
      columns: countColumns, rows,
    });
  }

  const ratesTable: MeasureTable = {
    key: 'site-escapes', title: 'Project escape rates and tier counts', source: escapePage + '#results',
    locator: 'Escape Rate and Across Tiers, BOARD and TIER_RESULTS in site.js', retrieved,
    condition: 'The project shows whole percentages for 20 Basic levels and 80 multi-room levels separately. Each multi-room tier has 20 levels. Blank cells mark unplayed tiers or incomplete coverage.',
    note: 'Each model uses the listed harness. DeepSeek uses medium effort on its first 15 multi-room attempts and high effort otherwise.',
    columns: [
      { name: 'Basic', definition: 'Escape rate over 20 single-room levels.', unit: '%', better: 'higher', kind: 'score' },
      { name: 'Multi-room', definition: 'Escape rate over all 80 multi-room levels.', unit: '%', better: 'higher', kind: 'score' },
      ...tiers.map(([name]): MeasureColumn => ({
        name, definition: 'Escapes on 20 ' + name + ' levels.', unit: 'count', better: 'higher', kind: 'score',
      })),
    ],
    rows: tables[1].rows.map(({ label, model, harnessId }) => {
      const pair = rates.get(label)!;
      return { label, ...(model ? { model } : {}), setting: harnesses.get(label), harnessId,
        values: [pair[0], pair[1] ?? null, ...tiers.map((_, i) => counts.get(label)?.[i] ?? null)] };
    }),
  };
  return [ratesTable, ...tables];
}
