import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { roboCommons } from './robocommons.ts';

const page = [
  '<a href="static/data/leaderboard.json">Results</a>',
  'All scores are on the repaired versions of the 300 tasks',
  'The DROID and LIBERO tracks use different checkpoints',
  '10 episodes per task on Kitchen and Blocks and 50 on LIBERO',
  'On LIBERO an episode ends after 520 steps',
  '2,000-step limit', 'compare them with their 520-step row',
  'A method can be rated before it has run every task',
].join(' ');

function policy(track: 'libero' | 'droid', n: number, longer = false) {
  const partial = n < 0, lib = track === 'libero', agent = partial || (lib && n < 6);
  const scope = lib ? '17 of 100' : '33 of 200';
  const suffix = lib ? (longer ? '_h2k@libero' : '@libero') : '';
  const frameworks = lib ? ['libero'] : ['blocks', 'kitchen'];
  const tasks = Object.fromEntries(frameworks.map(k => [k, !partial ? 100 : k === 'kitchen' ? 16 : 17]));
  const rating = Object.fromEntries(frameworks.map(k => [k, { r: 1000 + tasks[k], se: 23 }]));
  const scores = Object.fromEntries(frameworks.map(k => {
    const each = agent ? 3 : lib ? 50 : 10;
    const counts = partial ? [3, 3, 3, 3, tasks[k] - 12] : [20, 20, 20, 20, 20];
    return [k, [...counts, tasks[k]].map(count => ({ eps: count * each, succ: 0, se: 0, rate: 0 }))];
  }));
  return {
    id: (partial ? 'fable' : 'p' + n) + suffix,
    name: partial ? 'Claude Fable 5.2 (as policy)' :
      'Policy ' + n + (agent ? ' + Qwen3.8-27B' : '') + (longer ? ' (2000 steps)' : ''),
    org: partial ? 'Anthropic' : 'Test', type: agent ? 'Agent' : 'VLA',
    note: partial ? '3 episodes per task; same harness as Claude Opus 5.5; ' + scope +
      ' tasks: random plus adaptively chosen ones (near 50/50 for it), so compare its rating, not its success rate'
      : (longer ? '2000' : '520') + '-step episode limit',
    status: partial ? 'partial' : 'complete', track, paper: false, tasks, rating, scores,
  };
}

function feed() {
  const rows = [
    ...Array.from({ length: 38 }, (_, i) => policy('droid', i)),
    ...Array.from({ length: 19 }, (_, i) => policy('libero', i)),
    ...Array.from({ length: 6 }, (_, i) => policy('libero', i, true)),
    policy('droid', -1), policy('libero', -1),
  ];
  const total = rows.flatMap(r => Object.values(r.scores)).reduce((n, s) => n + s[5].eps, 0);
  return {
    results: 'repaired', rows, episodes: { paper: 0, total, since: total },
    families: ['Horizon', 'Semantic grounding', 'Articulation & affordance', 'Clutter', 'Spatial relations', 'Overall'],
    tracks: [
      { id: 'droid', label: 'DROID setup', frameworks: [
        { id: 'kitchen', label: 'MolmoSpaces – Kitchen' }, { id: 'blocks', label: 'RoboEval – Blocks' },
      ] },
      { id: 'libero', label: 'LIBERO', frameworks: [{ id: 'libero', label: 'LIBERO' }] },
    ],
  };
}

// Each module shares one immutable download across the three boards.
let fixture = 0;
async function read(data: ReturnType<typeof feed>, track: Parameters<typeof roboCommons>[0], match = true) {
  const mod: typeof import('./robocommons.ts') = await import('./robocommons.ts?fixture=' + fixture++);
  const board = mod.roboCommons(track);
  const original = globalThis.fetch;
  globalThis.fetch = async url => {
    if (String(url) === board.url) return new Response(page);
    assert.equal(String(url), board.feed);
    return Response.json(data);
  };
  try {
    const result = await board.fetchWithTables!(name =>
      match && name === 'Claude Fable 5.2' ? 'claude-fable-5-2' : undefined, '2026-12-22');
    assert.deepEqual(await board.fetch(), result.rows);
    return { rows: result.rows, table: result.tables[board.benchmark][0] };
  } finally { globalThis.fetch = original; }
}

test('RoboCommons keeps adaptive ratings separate from the 100-task success rates', async () => {
  for (const [track, count, tasks] of [['droid-blocks', 38, 17], ['droid-kitchen', 38, 16], ['libero-520', 19, 17]] as const) {
    const { rows, table } = await read(feed(), track);
    assert.equal(rows.length, count);
    assert.ok(rows.every(r => r.metrics?.tasks === 100 && !r.model.includes('Fable')));
    assert.equal(rows.filter(r => r.metrics?.rerunOverall !== undefined).length, track === 'libero-520' ? 6 : 0);
    assert.deepEqual(table.rows, [{
      label: 'Claude Fable 5.2 (as policy)', model: 'claude-fable-5-2', values: [1000 + tasks, 23, tasks, tasks * 3],
    }]);
    assert.deepEqual(table.columns.map(c => c.kind), ['score', 'stat', 'stat', 'stat']);
  }
});

test('RoboCommons refuses missing or changed adaptive samples', async () => {
  const changed = (edit: (p: ReturnType<typeof policy>) => void) => {
    const data = feed();
    edit(data.rows.at(-1)!);
    return read(data, 'libero-520');
  };
  await assert.rejects(changed(p => { p.note = p.note.replace('adaptively', 'uniformly'); }), /partial sample/);
  await assert.rejects(changed(p => { p.tasks.libero++; }), /tasks/);
  await assert.rejects(changed(p => { p.rating.libero.se = -1; }), /rating/);
  await assert.rejects(changed(p => { p.scores.libero[0].eps++; }), /success count/);
  await assert.rejects(changed(p => { p.scores.libero[5].eps -= 3; }), /Family totals/);
  await assert.rejects(changed(p => { p.id = 'unknown'; }), /partial sample/);
  await assert.rejects(read(feed(), 'droid-blocks', false), /identity/);
  const data = feed();
  data.rows.pop();
  await assert.rejects(read(data, 'droid-kitchen'), /partial sample/);
});
