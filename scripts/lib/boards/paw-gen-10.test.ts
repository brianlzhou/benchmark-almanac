import assert from 'node:assert/strict';
import test from 'node:test';
import board from '../../leaderboards/paw-gen-10.ts';
import { checkMeasureTables } from '../../../src/lib/measure-tables.ts';

const agents = ['Claude Fable 5.2', 'GPT-6.3 Astra', 'Gemini 4 Neon', 'Gemini 4 Carbon', 'GPT-6.2 Astra', 'Claude Opus 5.5',
  'Gemini 4 Argon', 'GPT-6 Astra', 'Gemini 4 Hydrogen', 'Kimi K3.1 Pro', 'GPT-6.2 Sol', 'Mistral Large 4', 'Muse Spark Open'];
const policies = ['FLUX 3 Action', 'Rho', 'MolmoAct 2', 'Pi 0.5', 'Cosmos 3 Nano', 'DiT-Flow', 'GR00T N1.7'];
const checkpoints = ['black-forest-labs/flux-3-action-base', 'microsoft/rho-fr3-duo', 'allenai/MolmoAct2', 'pi0.5 base',
  'nvidia/Cosmos3-Nano', 'From scratch', 'nvidia/GR00T-N1.7-3B'];
const env = ['Sort screws into bins', 'Datum-corner alignment', 'Pour screws into the funnel', 'Connect DC jack',
  'Route cable through closed hoops', 'Put tools in standing toolbox', 'Place loaded boxes in container (bimanual)',
  'Place spray bottles upright, nozzle forward (bimanual handover)', 'Open the toolbox with a screwdriver', 'Clamp electrical component'];
const metrics: [string, number, string][] = [
  ['success', 0.5, '50%'], ['progress', 0.575, '58%'], ['execution-quality', 0.8, '80%'],
  ['execution-time', -126.8, '127s'], ['execution-speed', 2.82, '2.8/min'], ['smoothness', -17.02, '-17.0'],
  ['jerk', -2.09, '2.1 m/s³'], ['safe-failure', 0.88, '88%'], ['contact-force', -37.88, '38 N'],
];
const fields = (items: string[]) => items.map(v => '<th>' + v + '</th>').join('');
const envKeys = env.map((_, i) => 'e' + String(i + 1).padStart(2, '0'));

function cell(column: string, rank: number, trained: boolean) {
  const task = column.startsWith('task-') ? env[Number(column.slice(5))] : undefined;
  const single = trained && column === 'task-9';
  const zero = !trained && column === 'task-0';
  const success = zero ? 0 : single ? 1 / 270 : column === 'avg' && rank === 1 ? 451 / 900 : 0.5;
  const readings = metrics.map(([k, key, printed]) => {
    if (zero && k.startsWith('execution-')) return [k, { text: '—' }];
    const text = k === 'success' && (zero || single) ? '0%' : printed;
    const spread = single && ['execution-time', 'execution-speed'].includes(k) ? undefined : '±3';
    return [k, { text, key: k === 'success' ? success : key, spread, rank, label: task && task + ': ' + text }];
  });
  const data = JSON.stringify(Object.fromEntries(readings)).replaceAll('"', '&quot;');
  return `<td data-score-column="${column}" data-score="${success}" data-rank="${rank}" data-spread="±3" data-readings="${data}">${zero || single ? '0%' : '50%'}</td>`;
}
function section(names: string[], hours?: number) {
  const trained = hours !== undefined;
  const tiers = trained ? ['D10', 'D100', 'D300'] : [];
  const axes = [...tiers, 'Nominal', 'Interpolation', 'Extrapolation'];
  const head = fields(['#', 'Model', 'Overall', '# Evals', ...tiers, 'Nominal', 'Interp.', 'Extrap.'])
    + env.map((v, i) => `<th><button title="${envKeys[i]}: ${v}">${envKeys[i]}</button></th>`).join('') + fields(['Open model']);
  const rows = names.map((v, i) => {
    const rank = i + 1;
    const slug = 'entry-' + rank;
    const star = trained && v !== 'DiT-Flow' ? '*' : '';
    const columns = [...axes.map(a => a.toLowerCase()), ...env.map((_, j) => 'task-' + j)];
    return `<tr data-model="${slug}"><td>${rank}</td><th><a href="/leaderboard/${slug}">${v}</a>${star}</th>`
      + cell('avg', rank, trained) + '<td>' + (trained ? 2700 : 900) + '</td>'
      + columns.map(c => cell(c, rank, trained)).join('') + '<td></td></tr>';
  });
  const charts = metrics.map(([key, , value]) => {
    const interval = key === 'success' ? '44%–57%' : value + '–' + value;
    const points = axes.map(a => a + ' ' + value + ' (95% CI ' + interval + ')').join(', ');
    const desc = names.map(v => v + ': ' + points + '.').join(' ');
    return `<figure data-metric-view="${key}"><svg><desc>${desc}</desc></svg></figure>`;
  });
  return `<section data-board-kind="${trained ? 'trained' : 'released'}" data-mid-training-hours="${hours ?? 0}">Success rate (%)
    <table><tr><th></th><th>Overall score</th></tr><tr>${head}</tr>${rows.join('')}</table>${charts.join('')}</section>`;
}
const html = section(agents) + section(policies, 0) + section(policies.slice(2).filter(v => v !== 'Cosmos 3 Nano'), 100)
  + '<table><tr>' + fields(['', ...policies]) + '</tr><tr>' + fields(['Starting checkpoint', ...checkpoints]) + '</tr></table>';

async function read(body: string) {
  const before = globalThis.fetch;
  try {
    globalThis.fetch = async url => {
      assert.equal(url, board.url);
      return new Response(body);
    };
    return await board.fetchWithTables!(() => 'catalog-model', '2026-12-22');
  } finally { globalThis.fetch = before; }
}

test('PAW keeps source rounding, signed readings, asymmetric limits and local policy identities', async () => {
  const { rows, tables } = await read(html);
  checkMeasureTables(tables, new Set(['paw-gen-10']), new Set(['catalog-model']));
  const detail = tables['paw-gen-10'];
  assert.deepEqual(detail.map(t => t.rows.length), [182, 39, 119, 42, 68, 24]);
  assert.equal(rows.length, 24);
  const [first, second] = rows;
  assert.deepEqual([first.score, second.score, second.metrics?.sourceRank], [50, 50, 2]);
  assert.equal(first.link, 'https://pokeandwiggle.com/leaderboard/entry-1');
  assert.deepEqual([first.low, first.high, first.metrics?.e01, first.metrics?.e10], [undefined, undefined, 0, 50]);
  assert.deepEqual(detail[0].rows[0].values, [50, 3, 58, 3, 80, 3, 127, 3, 2.8, 3, -17, 3, 2.1, 3, 88, 3, 38, 3]);
  assert.deepEqual(detail[1].rows[0].values.slice(0, 2), [44, 57]);
  assert.deepEqual(detail[0].rows[4].values.slice(4, 10), Array(6).fill(null));
  assert.deepEqual(detail[2].rows[16].values.slice(6, 10), [127, null, 2.8, null]);
  assert.ok(detail.slice(0, 2).every(t => t.rows.every(r => r.model === 'catalog-model')));
  assert.ok(detail.slice(2).every(t => t.rows.every(r => !r.model)));
  assert.ok(detail[2].rows[0].setting?.includes(checkpoints[0]));
  assert.equal(rows.filter(r => r.model.includes('fine-tune')).length, 9);
  assert.deepEqual(rows.filter(r => r.model.includes('from scratch')).map(r => r.setting), ['Trained M0', 'Trained M100']);
});

test('PAW rejects changes to source coverage, identity, units, signed keys, rankings and intervals', async () => {
  for (const [before, after] of [
    ['data-mid-training-hours="100"', 'data-mid-training-hours="0"'], ['>900<', '>899<'],
    ['pi0.5 base', 'pi0.6 base'], ['Rho</a>*', 'Rho</a>'], ['/leaderboard/entry-1', '/leaderboard/entry-2'],
    ['e01: Sort screws into bins', 'e01: Changed'], ['data-score-column="task-5"', 'data-score-column="task-6"'],
    ['data-score-column="d100"', 'data-score-column="d300"'], ['Claude Fable 5.2', 'GPT-6.3 Astra'],
    ['>50%</td>', '>51%</td>'], ['data-rank="1"', 'data-rank="2"'], ['data-spread="±3"', 'data-spread="±4"'],
    ['-126.8', '126.8'], ['127s', '127ms'], ['58%', '57%'], ['execution-quality', 'unknown'],
    ['44%–57%', '54%–57%'], ['Nominal 50%', 'Nominal 51%'], ['data-metric-view="success"', 'hidden'],
  ]) {
    const changed = html.replace(before, after);
    assert.notEqual(changed, html);
    await assert.rejects(read(changed), /PAW-GEN-10/, before);
  }
  await assert.rejects(read(html.replaceAll('Muse Spark Open', 'Another model')), /coverage/);
});
