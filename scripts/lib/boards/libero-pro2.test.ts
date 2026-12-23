import assert from 'node:assert/strict';
import test from 'node:test';
import { readLiberoPro2 } from '../../leaderboards/libero-pro2.ts';

type Args = Parameters<typeof readLiberoPro2>;
type Model = Args[0]['models'][number];
const policies = [
  'lingbot-va', 'molmoact2', 'cosmos-policy', 'pi0-5', 'xvla', 'fastwam', 'gr00t-n1-7', 'openvla-oft', 'anchor-align',
  'openvla-oft-m', 'openvla-oft-plus', 'openvla-oft-w', 'ript-vla', 'pi0', 'openvla', 'univla', 'pi0-fast',
  'nora', 'worldvla', 'cloudrobo-wm', 'simvla', 'paravla', 'noe-0-preview', 'gcwm-tcam', 'fi-1-preview',
];
const names: Record<string, string> = { 'openvla-oft-plus': 'OpenVLA-OFT+', 'openvla-oft': 'OpenVLA-OFT', pi0: 'π0' };
const groups = [
  ['condition', '01 02 03 04 05 07 08 09', '01 02 03 04 05 06'],
  ['environment', '06 10 11 12 13 14 22', '07 08 09'], ['observation', '15 16 19', '10 11 12 13'],
  ['execution', '20', '14 15 16'], ['robot', '17 18', '17 18 19'], ['language', '21', '20'],
];
const suites: Record<string, number[]> = { libero_spatial: [0, 8], libero_object: [1, 8], libero_goal: [3, 6], libero_10: [5, 8] };
const excluded = ['libero_spatial-0/S04', 'libero_spatial-8/S04', 'libero_goal-3/S05', 'libero_10-8/S04', 'libero_10-8/D06'];
const modes = ['static', 'dynamic'] as const;
const categories = (rate: number) => Object.fromEntries(groups.map(([name]) => [name, rate]));

function fixture(): Args {
  const catalog: Args[1] = {
    categories: groups.map(([id, s, d]) => ({
      id, name: id, static: s.split(' ').map(k => 'S' + k), dynamic: d.split(' ').map(k => 'D' + k),
    })),
    perturbations: [],
  };
  for (const group of catalog.categories) for (const mode of modes) {
    for (const id of group[mode]) catalog.perturbations.push({ id, name: 'Test ' + id, mode, category: group.id });
  }
  const models = policies.map((id, i): Model => {
    const base = id === 'molmoact2' ? null : 0.5;
    const baseSuites = Object.fromEntries(Object.keys(suites).map(key => [key, base]));
    const summary = { average: 0.5, categories: categories(0.5) };
    const report = () => ({ average: 0.4, categories: categories(0.4), delta: -0.2 });
    const m: Model = {
      id, name: names[id] ?? id, granularity: i < 9 ? 'suite' : 'task',
      scores: { base, baseSuites, overall: 0.5, static: { ...summary, cells: 87 }, dynamic: { ...summary, cells: 80 } },
      cells: [], taskRates: [],
    };
    if (i < 17) m.reportedScores = { base: 0.6, static: report(), dynamic: report() };
    if (id === 'pi0' || i >= 20) {
      const evaluatedAt = '2026-11-21';
      m.baseEvaluation = { evaluatedAt, rate: 0.5, taskCount: 8, trialsPerTask: 2 };
      m.evaluation = { evaluatedAt, plannedTrials: 678, validTrials: 678, invalidTrials: 0, exclusions: [], videoCount: 678,
        independentlyRetested: !id.endsWith('-preview') };
    }
    for (const [suite, tasks] of Object.entries(suites)) {
      for (const { id: direction } of catalog.perturbations) {
        if (suite === 'libero_spatial' && direction === 'S04') continue;
        m.cells.push({ suite, direction, rate: 0.5 });
        if (m.granularity === 'suite') continue;
        for (const t of tasks) {
          const task = suite + '-' + t;
          if (!excluded.includes(task + '/' + direction)) m.taskRates.push({ task, direction, rate: 0.5 });
        }
      }
      if (id === 'fi-1-preview') for (const t of tasks) m.taskRates.push({ task: suite + '-' + t, direction: 'BASE', rate: 0.5 });
    }
    return m;
  });
  const feed = { models, metric: 'Success rate',
    aggregation: 'Mean of available suite × perturbation success rates, including S22. Pool task counts within each suite × perturbation before averaging. Missing values are excluded, never zero-filled.' };
  return [feed, catalog, Object.fromEntries(policies.map(id => [id, { team: 'Team' }])), () => 'resolved', '2026-12-22'];
}

test('LIBERO-Pro2.0 separates historical reports, dated runs, pending retests and the Plus policy', () => {
  const { rows, tables } = readLiberoPro2(...fixture());
  const all = tables['libero-pro2'];
  const get = (model: string) => rows.find(r => r.model === model)!;
  assert.equal(rows.length, 25);
  assert.equal(all.length, 15);
  assert.equal(all.flatMap(t => t.rows).length, 1109);
  assert.equal(get('lingbot-va').metrics!.base, 60);
  assert.equal(get('lingbot-va').metrics!.static, 40);
  assert.equal(get('π0').metrics!.base, 50);
  assert.equal(get('π0').metrics!.static, 50);
  assert.equal(get('π0').date, '2026-11-21');
  assert.equal(get('π0').setting, undefined);
  assert.equal(get('fi-1-preview').setting, 'Independent retest pending');
  assert.deepEqual(all[0].rows.find(r => r.label === 'molmoact2')!.values.slice(0, 5), [60, null, null, null, null]);
  assert.equal(all[0].rows.find(r => r.label === 'OpenVLA-OFT+')!.model, undefined);
  assert.equal(all[0].rows.find(r => r.label === 'OpenVLA-OFT')!.model, 'resolved');
  assert.deepEqual(all[1].rows.find(r => r.label === 'π0')!.values.slice(0, 3), [60, 40, -20]);
  assert.equal(get('nora').metrics!.S04, 50);
});

test('LIBERO-Pro2.0 pools unequal trial counts, retaining an actual zero and an inapplicable task', () => {
  const args = fixture();
  const m = args[0].models.find(m => m.id === 'pi0')!;
  const e = m.evaluation!;
  e.exclusions.push({ task: 'libero_10-5', direction: 'D19', plannedTrials: 2, validTrials: 1 });
  e.validTrials--;
  e.invalidTrials++;
  const rate = m.taskRates.find(t => t.task === 'libero_10-5' && t.direction === 'D19')!;
  rate.rate = 0;
  const cell = m.cells.find(c => c.direction === 'D19' && c.suite === 'libero_10')!;
  cell.rate = 1 / 3;
  m.scores.overall -= 1 / (6 * 167);
  m.scores.dynamic.average -= 1 / (6 * 80);
  m.scores.dynamic.categories = { ...m.scores.dynamic.categories, robot: 0.5 - 1 / (6 * 12) };
  const { rows, tables } = readLiberoPro2(...args);
  const row = rows.find(r => r.model === 'π0')!;
  assert.equal(row.score, m.scores.overall * 100);
  assert.equal(row.metrics!.valid, 677);
  assert.equal(row.metrics!.excluded, 1);
  const value = (comparison: string, shift: string, column: string) => {
    const table = tables['libero-pro2'].find(t => t.key === comparison)!;
    const r = table.rows.find(r => r.label === 'π0' && r.setting?.startsWith(shift))!;
    return r.values[table.columns.findIndex(c => c.name === column)];
  };
  assert.equal(value('dynamic-robot', 'D19', 'Long 5'), 0);
  assert.equal(value('static-condition', 'S04', 'Spatial 0'), null);
  rate.rate = 0.5;
  assert.throws(() => readLiberoPro2(...args), /task denominator/);
});

test('LIBERO-Pro2.0 rejects missing coverage, changed scope and inconsistent rates', () => {
  const bad: ((m: Model[], args: Args) => void)[] = [
    m => m.pop(), m => { m[0].cells[0].rate = -0.1; }, m => m[0].cells.pop(),
    m => { m[0].cells[0] = m[0].cells[1]; }, m => { m[0].scores.static.average = 0.4; },
    m => { m[0].scores.overall = 0.4; }, m => { m[0].scores.baseSuites.libero_goal = 0.1; },
    m => { m[0].reportedScores!.dynamic.delta = 0; }, m => { delete m[1].reportedScores; },
    m => { m[10].name = 'OpenVLA'; }, m => { m[10].granularity = 'suite'; m[10].taskRates = []; },
    m => { m[10].taskRates[0].rate = 0; }, m => { m[13].evaluation!.validTrials--; },
    m => { m[13].baseEvaluation!.rate = 0; }, m => { delete m[13].evaluation; },
    m => { delete m[22].evaluation!.independentlyRetested; },
    m => { m[24].taskRates = m[24].taskRates.filter(t => t.direction !== 'BASE'); },
    m => { m[24].taskRates.find(t => t.direction === 'BASE')!.rate = 0; },
    (_, args) => { args[1].categories[0].dynamic.pop(); }, (_, args) => { args[0].aggregation = 'Unweighted'; },
  ];
  for (const change of bad) {
    const args = fixture();
    change(args[0].models, args);
    assert.throws(() => readLiberoPro2(...args), /LIBERO-Pro2.0 changed/, String(change));
  }
});
