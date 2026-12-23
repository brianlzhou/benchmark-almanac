import type { MeasureColumn, MeasureTable } from '../../src/lib/measure-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text, type Cell } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://pokeandwiggle.com/leaderboard';
const environments = [
  'Sort screws into bins', 'Datum-corner alignment', 'Pour screws into the funnel', 'Connect DC jack',
  'Route cable through closed hoops', 'Put tools in standing toolbox', 'Place loaded boxes in container (bimanual)',
  'Place spray bottles upright, nozzle forward (bimanual handover)', 'Open the toolbox with a screwdriver', 'Clamp electrical component',
];
const environmentKeys = environments.map((_, i) => 'e' + String(i + 1).padStart(2, '0'));
const placement = ['Nominal', 'Interpolation', 'Extrapolation'];
const tiers = ['D10', 'D100', 'D300'];
const checkpoints = new Map([
  ['FLUX 3 Action', 'black-forest-labs/flux-3-action-base'], ['Rho', 'microsoft/rho-fr3-duo'],
  ['MolmoAct 2', 'allenai/MolmoAct2'], ['Pi 0.5', 'pi0.5 base'], ['Cosmos 3 Nano', 'nvidia/Cosmos3-Nano'],
  ['DiT-Flow', 'From scratch'], ['GR00T N1.7', 'nvidia/GR00T-N1.7-3B'],
]);
const groups = {
  'released-0': { key: 'agentic', setting: 'Agentic', scope: 'Models write robot code from ten demonstrations per environment.',
    required: ['Claude Fable 5.2', 'GPT-6.3 Astra', 'Gemini 4 Neon', 'Gemini 4 Carbon', 'GPT-6.2 Astra', 'Claude Opus 5.5',
      'Gemini 4 Argon', 'GPT-6 Astra', 'Gemini 4 Hydrogen', 'Kimi K3.1 Pro', 'GPT-6.2 Sol', 'Mistral Large 4', 'Muse Spark Open'] },
  'trained-0': { key: 'm0', setting: 'Trained M0', scope: 'Poke & Wiggle trains task-specific policies without mid-training.',
    required: [...checkpoints.keys()] },
  'trained-100': { key: 'm100', setting: 'Trained M100', scope: 'Poke & Wiggle uses 100 hours of robot data for mid-training before task-specific training.',
    required: ['Pi 0.5', 'MolmoAct 2', 'DiT-Flow', 'GR00T N1.7'] },
};

// The source negates three sort keys. Smoothness is a signed SPARC score and stays negative.
const metrics = [
  ['success', 'Success', '%', 'higher', 'Episodes rated Ok or Excellent.'],
  ['progress', 'Progress', '%', 'higher', 'Share of task steps completed.'],
  ['execution-quality', 'Execution quality', '%', 'higher', 'Share of successes rated Excellent.'],
  ['execution-time', 'Execution time', 'seconds', 'lower', 'Mean active time on successful episodes.'],
  ['execution-speed', 'Execution speed', 'steps/min', 'higher', 'Steps per active minute on successful episodes.'],
  ['smoothness', 'Smoothness', 'SPARC', 'higher', 'Spectral arc length of arm motion. Values closer to −1 mean smoother movement.'],
  ['jerk', 'Average jerk', 'm/s³', 'lower', 'Mean end-effector jerk after filtering at 10 Hz.'],
  ['safe-failure', 'Safe failure rate', '%', 'higher', 'Share of failures ending with both arms in working order.'],
  ['contact-force', 'Maximum contact force', 'N', 'lower', 'Mean of the largest force either arm exerted in each episode.'],
] as const;
const suffix = ['%', '%', '%', 's', '/min', '', ' m/s³', '%', ' N'];
const values: MeasureColumn[] = metrics.flatMap(([, name, unit, better, definition]) => [
  { name, definition, unit, better, kind: 'score' },
  { name: name + ' ±', definition: 'Rounded spread printed alongside ' + name.toLowerCase() + '.', unit: unit === '%' ? 'percentage points' : unit, better: null, kind: 'stat' },
]);
const limits: MeasureColumn[] = metrics.flatMap(([, name, unit]) => ['lower', 'upper'].map(end => ({
  name: name + ', ' + end, definition: 'Published ' + end + ' endpoint of the 95% confidence interval.', unit, better: null, kind: 'stat' as const,
})));

function displayed(value: string, i: number) {
  const m = /^(-?\d+(?:\.\d+)?)(.*)$/.exec(value.replaceAll('\u200b', ''));
  if (!m || m[2] !== suffix[i] || !Number.isFinite(+m[1]) || (i === 5 ? +m[1] > -1 : +m[1] < 0) ||
      (suffix[i] === '%' && +m[1] > 100)) throw new Error('Invalid PAW-GEN-10 value or unit');
  return +m[1];
}

interface Reading { text: string; key?: number; spread?: string; rank?: number; label?: string }
// Multiply only for validation. For example, binary 0.575 * 100 falls just below the printed 58%.
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 0 });
function readings(cell: Cell, key: string, episodes: number, environment?: string) {
  const data: Record<string, Reading> = JSON.parse(text(cell.attrs['data-readings'] ?? '{}'));
  const success = data.success;
  if (cell.attrs['data-score-column'] !== key || !success || Object.keys(data).length !== metrics.length ||
      cell.text !== success.text || cell.attrs['data-spread'] !== success.spread ||
      Number(cell.attrs['data-score']) !== success.key || Number(cell.attrs['data-rank']) !== success.rank)
    throw new Error('PAW-GEN-10 table and readings disagree');
  const count = success.key! * episodes;
  if (Math.abs(count - Math.round(count)) > 1e-8) throw new Error('Invalid PAW-GEN-10 success denominator');
  const numbers: (number | null)[] = [];
  for (const [i, [metric, , unit, better]] of metrics.entries()) {
    const r = data[metric];
    const conditional = metric.startsWith('execution-');
    if (conditional && success.key === 0) {
      if (r?.text !== '—' || r.key !== undefined || r.spread !== undefined || r.rank !== undefined)
        throw new Error('Review PAW-GEN-10 results without successes');
      numbers.push(null, null);
      continue;
    }
    if (!r || typeof r.key !== 'number' || !Number.isFinite(r.key) || !Number.isSafeInteger(r.rank) || r.rank! < 1 ||
        (environment && r.label !== environment + ': ' + r.text.replaceAll('\u200b', '')))
      throw new Error('Invalid PAW-GEN-10 reading or environment');
    const raw = unit === '%' ? r.key * 100 : better === 'lower' ? -r.key : r.key;
    const shown = displayed(r.text, i);
    const rounded = unit === '%' ? parseFloat(percent.format(r.key)) : metric === 'jerk' ? Number(raw.toPrecision(2))
      : Number(raw.toFixed(metric === 'smoothness' || metric === 'execution-speed' ? 1 : 0));
    if (shown !== rounded || (unit === '%' && (raw < 0 || raw > 100)) || (metric !== 'smoothness' && raw < 0))
      throw new Error('Review PAW-GEN-10 rounding or sort direction');
    const spread = r.spread?.match(/^±(\d+(?:\.\d+)?)$/);
    // An execution with a single observed success can lack a time or speed spread.
    const single = Math.round(count) === 1 && (metric === 'execution-time' || metric === 'execution-speed');
    if (spread ? !Number.isFinite(+spread[1]) : !single || r.spread !== undefined)
      throw new Error('Invalid PAW-GEN-10 spread');
    numbers.push(shown, spread ? +spread[1] : null);
  }
  return { numbers, rank: success.rank!, key: success.key! };
}

// Only the chart descriptions publish interval endpoints. A cell's rounded ± value cannot reconstruct them.
function intervals(block: string) {
  const found = new Map<string, [number, number, number]>();
  for (const figure of block.matchAll(/<figure\b[^>]*data-metric-view="([^"]+)"[^>]*>([\s\S]*?)<\/figure>/g)) {
    const i = metrics.findIndex(([key]) => key === figure[1]);
    const description = text(figure[2].match(/<desc\b[^>]*>([\s\S]*?)<\/desc>/)?.[1] ?? '');
    if (i < 0 || !description.endsWith('.')) throw new Error('Missing PAW-GEN-10 chart description');
    for (const entry of description.slice(0, -1).split('. ')) {
      const [model, series] = entry.split(': ');
      for (const observation of series.split(', ')) {
        const m = /^(\w+) (.+?) \(95% CI (.+?)–(.+?)\)$/.exec(observation);
        if (!m) throw new Error('Invalid PAW-GEN-10 chart interval');
        const key = model + '|' + m[1] + '|' + i;
        const [point, low, high] = m.slice(2).map(v => displayed(v, i));
        if (found.has(key) || low > point || high < point) throw new Error('Invalid or duplicate PAW-GEN-10 interval');
        found.set(key, [point, low, high]);
      }
    }
  }
  return found;
}

async function read(resolve: (name: string) => string | undefined, retrieved: string) {
  const html = await fetchText(url);
  const sections = [...html.matchAll(/<section\b[^>]*data-board-kind="([^"]+)"[^>]*data-mid-training-hours="(\d+)"[^>]*>/g)];
  const seen = new Set<string>();
  const results: LeaderboardRow[] = [];
  const detail: MeasureTable[] = [];
  const training = tables(html).find(t => t[1]?.[0]?.text === 'Starting checkpoint');
  if (!training || [...checkpoints].some(([name, value]) => training[1][training[0].findIndex(c => c.text === name)]?.text !== value))
    throw new Error('Review PAW-GEN-10 starting checkpoints');
  for (const [index, section] of sections.entries()) {
    const id = section[1] + '-' + section[2];
    const group = groups[id as keyof typeof groups];
    if (!group || seen.has(id)) throw new Error('PAW-GEN-10 board changed');
    seen.add(id);
    const trained = section[1] === 'trained';
    const block = html.slice(section.index, sections[index + 1]?.index);
    const [labels, header, ...rows] = tables(block)[0] ?? [];
    const slugs = [...block.matchAll(/<tr\b[^>]*data-model="([^"]+)"/g)].map(m => m[1]);
    const scope = [...(trained ? tiers : []), ...placement];
    const lead = ['#', 'Model', 'Overall', '# Evals', ...(trained ? tiers : []), 'Nominal', 'Interp.', 'Extrap.'];
    const axes = ['Overall', ...scope, ...environmentKeys];
    if (slugs.length !== rows.length || !labels?.[1]?.text.includes('Overall score') || !block.includes('Success rate (%)') ||
        header?.map(c => c.text).join('|') !== [...lead, ...environmentKeys, 'Open model'].join('|') ||
        environments.some((name, i) => !header[lead.length + i].html.includes('title="' + environmentKeys[i] + ': ' + name + '"')))
      throw new Error('PAW-GEN-10 success columns changed');

    const chart = intervals(block);
    const measurements: MeasureTable['rows'] = [];
    const bounds: MeasureTable['rows'] = [];
    const models = new Set<string>();
    const links = new Set<string>();
    let prior = 1;
    for (const [position, row] of rows.entries()) {
      const label = row[1]?.text.replace(/\s*\*$/, '');
      const path = row[1]?.html.match(/<a\s+href="(\/leaderboard\/[a-z0-9-]+)"/)?.[1];
      const attempts = Number(row[3]?.text.replaceAll(',', ''));
      const start = trained ? checkpoints.get(label) : undefined;
      const scratch = start === 'From scratch';
      if (!label || models.has(label) || !path || path !== '/leaderboard/' + slugs[position] || links.has(path) || row.length !== header.length ||
          attempts !== (trained ? 2700 : 900) || (trained && !start) || row[1].text.endsWith('*') !== (trained && !scratch))
        throw new Error('Incomplete or duplicate PAW-GEN-10 identity');
      models.add(label);
      links.add(path);
      // The publisher trains a separate policy for each task and tier. A starting checkpoint receives no model credit.
      const model = trained ? label + ' (PAW ' + group.key.toUpperCase() + (scratch ? ' from scratch)' : ' fine-tune)') : label;
      const modelId = trained ? undefined : resolve(label);
      const policy = trained ? group.setting + (scratch ? ' from scratch (ImageNet encoder)' : ' fine-tune of ' + start) : group.setting;
      const rowMetrics: Record<string, number> = { attempts };
      let overall = 0;
      for (const [j, axis] of axes.entries()) {
        const env = environmentKeys.indexOf(axis);
        const column = j === 0 ? 'avg' : env >= 0 ? 'task-' + env : axis.toLowerCase();
        const cell = row[j === 0 ? 2 : j + 3];
        const episodes = attempts / (j === 0 ? 1 : env < 0 ? 3 : 10);
        const { numbers, rank, key } = readings(cell, column, episodes, environments[env]);
        const dimension = env < 0 ? axis : axis + ': ' + environments[env];
        const identity = { label, ...(modelId ? { model: modelId } : {}), setting: policy + ', ' + dimension };
        measurements.push({ ...identity, values: numbers });
        if (j === 0) {
          if (rank !== position + 1 || row[0].text !== String(rank) || key > prior) throw new Error('Review PAW-GEN-10 ranking');
          prior = key;
          overall = numbers[0]!;
          rowMetrics.sourceRank = rank;
          rowMetrics.successSpread = numbers[1]!;
          for (const [i, [metric]] of metrics.entries()) {
            const value = numbers[i * 2];
            if (i > 0 && value !== null) rowMetrics[metric] = value;
          }
        } else {
          rowMetrics[env < 0 && !tiers.includes(axis) ? axis.toLowerCase() : axis] = numbers[0]!;
          if (env >= 0) continue;
          const endpoints: (number | null)[] = [];
          for (const i of metrics.keys()) {
            const chartKey = label + '|' + axis + '|' + i;
            const interval = chart.get(chartKey);
            if ((interval?.[0] ?? null) !== numbers[i * 2]) throw new Error('PAW-GEN-10 interval and table disagree');
            endpoints.push(interval?.[1] ?? null, interval?.[2] ?? null);
            chart.delete(chartKey);
          }
          bounds.push({ ...identity, values: endpoints });
        }
      }
      results.push({ model, score: overall, setting: group.setting, link: new URL(path, url).href, metrics: rowMetrics });
    }
    if (chart.size || group.required.some(name => !models.has(name))) throw new Error('Incomplete PAW-GEN-10 model or chart coverage');
    const title = trained ? group.key.toUpperCase() : group.setting;
    const common = { source: url, retrieved, condition: group.scope,
      locator: 'Reality Check, ' + title + ', Overall, placement, ' + (trained ? 'demonstration tier, ' : '') + 'and environment columns.' };
    detail.push({ ...common, key: group.key + '-readings', title: title + ' measurements', columns: values, rows: measurements,
      note: 'The table shows the published rounded values and ± spreads. Blank cells indicate unavailable measurements.' },
      { ...common, key: group.key + '-intervals', title: title + ' confidence intervals', columns: limits, rows: bounds,
        locator: 'Reality Check, ' + title + ', ' + (trained ? 'Data Scaling and Spatial Generalization charts.' : 'Spatial Generalization chart.'),
        note: 'The chart descriptions give the 95% confidence limits over evaluation episodes.' });
  }
  if (seen.size !== 3) throw new Error('Missing PAW-GEN-10 setting');
  return { rows: results, tables: { 'paw-gen-10': detail } };
}

const board: Leaderboard = {
  benchmark: 'paw-gen-10', url,
  feed: url + ' (Reality Check, agentic and trained M0/M100 tables, Overall success)',
  terms: 'Public aggregate tables. Robots.txt returns 404. The imprint and privacy policy state no additional leaderboard restrictions.',
  headline: 'Poke & Wiggle ranks each setting before rounding success to whole percentages. M0 and M100 use locally trained policies. DiT-Flow has no public policy checkpoint and starts with an ImageNet encoder.',
  stats: {
    attempts: { name: 'Evaluations', unit: 'count' },
    sourceRank: { name: 'Rank within setting', unit: 'count' },
    successSpread: { name: 'Success spread (± percentage points)', unit: 'score' },
    ...Object.fromEntries(metrics.slice(1).map(([key, name, unit, better, note]) =>
      [key, { name: unit === '%' || unit === 'seconds' ? name : name + ' (' + unit + ')', unit: unit === '%' || unit === 'seconds' ? unit : 'score', better, note }])),
  },
  parts: {
    nominal: 'Nominal', interpolation: 'Interpolation', extrapolation: 'Extrapolation', D10: 'D10', D100: 'D100', D300: 'D300',
    ...Object.fromEntries(environmentKeys.map((key, i) => [key, { name: key + ': ' + environments[i], group: 'Environment' }])),
  },
  async fetch() { return (await read(() => undefined, '')).rows; },
  fetchWithTables: read,
};
export default board;
