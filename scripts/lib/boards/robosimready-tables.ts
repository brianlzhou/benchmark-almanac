import type { MeasureColumn, MeasureRow, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { engines, launchers, roboFeed, roboFigures, tracks, type Figures, type Summary } from './robosimready.ts';
import { simulationHarness } from './simulation-harness.ts';

const stat = (name: string, definition: string, unit: string): MeasureColumn =>
  ({ name, definition, unit, better: null, kind: 'stat' });
const score = (name: string, definition: string, unit = 'score'): MeasureColumn =>
  ({ name, definition, unit, better: 'higher', kind: 'score' });
const costs = [
  stat('Time', 'Mean wall time per session.', 'minutes'),
  stat('Input', 'Mean input per session, including cache reads and writes.', 'million tokens'),
  stat('Output', 'Mean output per session, including reasoning tokens.', 'thousand tokens'),
  stat('Cost', 'Mean session cost at the provider’s list prices.', 'USD'),
];

const metric: Record<string, string> = {
  recall: 'share of annotated objects matched after registration',
  size_error: 'relative error in object dimensions', center_error: 'distance between matched centers in room coordinates',
  furniture_fit: 'center error after fitting the furniture', distance_mae: 'absolute error in distances between object pairs',
  body_type: 'share of objects correctly classified as rigid or deformable',
  psnr: 'peak signal-to-noise ratio at the source cameras', ssim: 'structural similarity at the source cameras',
  depth_mae: 'absolute depth error at the source cameras', missed_rays: 'share of observed rays with no reconstructed depth',
  chamfer: 'Chamfer distance to the reference', rmse: 'root mean square distance to the reference',
  fscore_5cm: 'point-cloud F-score within 5 cm', fscore_10cm: 'point-cloud F-score within 10 cm',
  valid: 'share passing the passive and drop tests', tasks: 'pass rate across both robots and task chains, with zero for failed readiness',
  scale_free_chamfer: 'Chamfer distance after correcting for scale', fscore_5mm: 'surface F-score within 5 mm',
  mass_error: 'relative mass error against YCB specifications', ready: 'share of packages that pass the simulation readiness checks',
  drift: 'center displacement at rest', soft: 'share of deformables that dent at least 2.5 mm under the probe',
  dent: 'depth of the dent under the probe', stiffness: 'effective stiffness at probe contact',
  grasp: 'grasp, lift and release success among eligible rigid objects',
  passed: 'share of replays that pass all three checks', contact: 'share that reproduce the recorded contact',
  free_space: 'share with no unintended contact between the robot and scene', end_state: 'share with the correct final object placement',
  wrist_depth: 'absolute relative depth error at the held-out wrist camera', settle: 'object displacement before replay',
};
for (const [key, region] of Object.entries({
  wrist: 'the held-out wrist view', given: 'exterior views with the robot masked',
  object: 'the moved object region', target: 'the target region',
})) {
  metric[key + '_psnr'] = 'peak signal-to-noise ratio for ' + region;
  metric[key + '_ssim'] = 'structural similarity for ' + region;
}

const trackNotes = {
  scenes: 'The scene checks include room tasks on both robots.',
  objects: 'The gripper fits 21 public and 31 private rigid objects. Only 20 of 55 private objects have validated reference shapes.',
  demos: 'The replay must pass the contact, free-space and final placement checks. Only public DROID episodes provide wrist depth.',
};
const panels = [
  ['scene_tasks', 'Room task pass rate', '86 public ARKit rooms', 'Mean room task pass rate.'],
  ['rigid_grasp', 'Rigid grasp success', '52 eligible objects from 85 rigid objects before filtering, including 21 public and 31 private eligible objects',
    'Share of eligible objects that pass the grasp, lift and release test.'],
  ['deformable_soft', 'Softness pass rate', '20 public deformable objects', 'Share passing the softness probe.'],
  ['droid_pass', 'Replay pass rate', '88 public DROID episodes', 'Share passing all three replay checks.'],
];
const profile = {
  scenes: ['Object recall', 'Source structural similarity', 'Point-cloud F-score at 5 cm', 'Physics validity', 'Simulation readiness', 'Room task pass rate'],
  objects: ['Shape F-score at 5 mm', '100 minus relative size error', 'Simulation readiness', 'Grasp pass rate', 'Softness pass rate'],
  demos: ['Wrist structural similarity', 'Contact success', 'Free-space success', 'Correct final placement', 'Replay pass rate'],
};
const groups = {
  scenes: 'Rooms receive task credit only after passing readiness. Most means at least half the tasks.',
  objects: 'The authors include only the 21 public YCB objects that fit the gripper.',
  demos: 'The paths connect the contact check to the final placement. A full pass also requires free space.',
};

export function roboTables(d: Summary, f: Figures, resolve: (s: string) => string | undefined, retrieved: string): MeasureTable[] {
  const out: MeasureTable[] = [];
  const agent = (id: string, values: MeasureRow['values'], detail?: string): MeasureRow => {
    const label = d.agents[id];
    const model = resolve(label);
    const harnessId = simulationHarness('robosimready', launchers[id]);
    return { label, ...(model ? { model } : {}), setting: [launchers[id], detail].filter(Boolean).join(' · '), harnessId, values };
  };
  const add = (source: string, key: string, title: string, locator: string, condition: string,
    columns: MeasureColumn[], rows: MeasureRow[], note?: string) => {
    out.push({ key, title, source, locator, retrieved, condition, ...(note ? { note } : {}), columns, rows });
  };
  // The paper tables already give the category scores and overall for each split, and private session costs.
  for (const [engine, name] of Object.entries(engines)) {
    for (const split of ['public', 'private'] as const) {
      const includeCost = split === 'public';
      const suffix = engine + '-' + split;
      const heading = name + ' · ' + split + ' items';
      const scope = 'The authors use one independent 45-minute session per item. ';
      const rows = d.rows.filter(r => r.engine === engine && r.split === split);
      add(roboFeed, 'tracks-' + suffix, heading + ' · track scores and resource use', 'rows · ' + suffix + ' · tracks and cost',
        scope + (includeCost ? 'The 224 public items include deformable objects.' :
          'The 101 private items exclude the material category. Only 20 of 55 private objects have validated shapes.'),
        [...tracks.map(t => score(d.tracks[t].label, 'The authors compute this track score from rounded category scores.')),
          ...costs.slice(0, includeCost ? 4 : 3)],
        rows.map(r => agent(r.agent, [...tracks.map(t => r.tracks[t].score), r.cost.minutes, r.cost.input_million,
          r.cost.output_thousand, ...(includeCost ? [r.cost.usd] : [])])));
      for (const track of tracks) {
        const entries = d.detail.filter(r => r.track === track && r.engine === engine && r.split === split);
        const keys = Object.keys(entries[0].metrics);
        const columns = keys.map((k): MeasureColumn => {
          const { label, unit, direction, aggregation } = d.definitions[track][k];
          if (!metric[k] || !aggregation) throw new Error('RoboSimReady: review ' + track + '.' + k);
          const definition = (aggregation === 'median' ? 'Median ' : 'Mean ') + metric[k] + '.';
          return { name: label, definition, unit, better: direction, kind: direction ? 'score' : 'stat' };
        });
        add(roboFeed, 'detail-' + track + '-' + suffix, heading + ' · ' + d.tracks[track].label,
          'detail · ' + suffix + ' · ' + track + '.metrics',
          scope + d.tracks[track][split] + ' items. ' + trackNotes[track], columns,
          entries.map(r => agent(r.agent, keys.map(k => r.metrics[k]))),
          'A blank means the authors report no value. A zero is an observed result.');
      }
    }
  }
  for (const split of ['all', 'private'] as const) {
    add(roboFeed, 'track-cost-' + split, 'Session costs by track · ' + split + ' items', 'perTrackCost · ' + split,
      split === 'all' ? 'The authors report mean resource use across public and private items for each 45-minute session type.' :
        'GPT-6 Astra ran only on private items. The authors report its mean resource use for each 45-minute session type.',
      costs, d.perTrackCost.filter(r => r.split === split).map(r => agent(r.agent,
        [r.cost.minutes, r.cost.input_million, r.cost.output_thousand, r.cost.usd], engines[r.engine] + ' · ' + d.tracks[r.track].label)));
  }
  // The figure rounds to tenths of a percent. The summary publishes the original ratios.
  for (const [panel, title, sample, definition] of panels) {
    const budgets = [15, 30, 45];
    const rows = d.rows.filter(r => r.split === 'all').map(({ engine, agent: id }) => {
      const values = budgets.map(b => {
        const points = d.budgetMetrics.filter(p => p.panel === panel && p.engine === engine && p.agent === id && p.budget_min === b);
        const dots = f.budget.filter(p => p.panel === panel && p.engine === engine && p.agent === id && p.budget === b);
        if (points.length !== 1 || dots.length !== 1 || Math.abs(100 * points[0].value - dots[0].value) > 0.050001 ||
            (panel === 'rigid_grasp' ? points[0].n !== 85 || dots[0].n !== 52 : points[0].n !== dots[0].n))
          throw new Error('RoboSimReady: review budget ' + panel);
        return points[0].value;
      });
      return agent(id, values, engines[engine]);
    });
    add(roboFeed, 'rates-' + panel.replaceAll('_', '-'), title + ' by time budget', 'budgetMetrics · ' + panel,
      'Each budget uses one independent session per eligible item. The sample covers ' + sample + '.',
      budgets.map(b => score(b + ' min', definition, 'ratio')), rows);
  }
  add(roboFeed, 'room-counts', 'Room task outcomes by robot', 'roomTasks',
    'Counts pool agents and budgets across loadable public rooms, including rooms that fail readiness checks.',
    [stat('Passed', 'Successful task attempts.', 'count'), stat('Total', 'Task attempts in loadable rooms.', 'count')],
    d.roomTasks.map(r => ({ label: r.task, setting: engines[r.engine] + ' · ' + r.robot, values: [r.passed, r.total] })));
  for (const track of tracks) {
    const label = d.tracks[track].label;
    const { axes, agents } = f.radar[track];
    add(roboFigures, 'profile-' + track, label + ' · public agent profiles', 'radar.' + track,
      'Each axis uses the published mean across both engines on public items at 45 minutes. A load failure scores zero.',
      axes.map((axis, i) => score(axis, profile[track][i] + ' on a 0–100 scale.')),
      Object.entries(agents).map(([id, values]) => agent(id, values)));
    const { n, flows } = f.sankey[track];
    if (flows.reduce((sum, r) => sum + r[2], 0) !== n) throw new Error('RoboSimReady: review ' + track + ' outcomes');
    add(roboFigures, 'outcomes-' + track, label + ' · outcomes by stage', 'sankey.' + track + '.flows',
      'The authors pool ' + n + ' public sessions across all agents, budgets and engines. ' + groups[track],
      [stat('Sessions', 'Sessions in this path from check to outcome.', 'count')],
      flows.map(([start, end, count]) => ({ label: start + ' → ' + end, values: [count] })));
  }
  const sample = 'The authors sample 60 public sessions per agent and track, or 180 sessions per agent.';
  add(roboFigures, 'trajectories', 'Logged tool calls and stopping times', 'trajectories · calls and stop', sample,
    [stat('Calls', 'Mean logged tool calls per session.', 'count'),
      ...['First quartile', 'Median', 'Third quartile'].map(q => stat(q, q + ' of the time budget fraction used before stopping.', 'ratio'))],
    Object.entries(f.trajectories).map(([id, t]) => agent(id, [t.calls, ...t.stop])),
    'The site reports a median of 0.259 for Claude Opus 5.5. Section 6.2 of the paper gives 29%. Codex CLI omits image views.');
  for (const [id, t] of Object.entries(f.trajectories)) {
    if (t.n !== 180 || t.acts.length !== 7 || t.grid.length !== t.acts.length || t.grid.some(a => a.length !== 20))
      throw new Error('RoboSimReady: review logged calls');
    add(roboFigures, 'calls-' + id.replaceAll('.', '-'), d.agents[id] + ' · logged calls by activity',
      'trajectories.' + id + '.grid and acts', sample + ' Each row covers 5% of the time budget.',
      t.acts.map(a => stat(a, 'Mean logged calls per session for this activity and time interval.', 'count')),
      t.grid[0].map((_, i) => agent(id, t.grid.map(a => a[i]), i * 5 + '–' + (i + 1) * 5 + '%')),
      id === 'gpt-6.1-sol' ? 'Codex CLI logs no image views. The zero counts do not establish whether this agent viewed images.' : undefined);
  }
  return out;
}
