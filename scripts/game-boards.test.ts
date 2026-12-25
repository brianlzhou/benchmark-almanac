import assert from 'node:assert/strict';
import { test } from 'node:test';
import builds, { gameBuilds, originalBuilds } from './leaderboards/3dgameagentbench.ts';
import gamesBoard, { games, originalRuns, quickGameResults } from './leaderboards/quickgamebench.ts';

function delivery() {
  const scores = { overall: 47, atom: 68.8, game: 4, earlierModule: 61, earlierAtom: 76, finalModule: 31, finalAtom: 62 };
  return {
    version: '1.0', games: 65, requests: 529, tests: { overall: 1071, earlier: 491, final: 580 },
    models: originalBuilds.map(([model, harness, vendor]) => ({
      model, harness, vendor, scores: { ...scores },
      judgeModule: { step5: 45, terra: 44, deepseek: 46 },
      subsystemAtomPass: { core: 80, physics: 71, controls: 67, rendering: 84, ui: 73 },
    })),
    average: scores,
  };
}

test('3DGameAgentBench retains the published fit and the three original judge scores', () => {
  const source = delivery();
  const rows = gameBuilds(source);
  assert.equal(rows.length, 25);
  assert.equal(rows[0].score, 47);
  assert.deepEqual(rows[0].metrics, { atom: 68.8, game: 4, earlierModule: 61, earlierAtom: 76,
    finalModule: 31, finalAtom: 62, core: 80, physics: 71, controls: 67, rendering: 84, ui: 73, step5: 45, terra: 44, deepseek: 46 });
  assert.equal(rows.find(r => r.model === 'MiMo-V2.6-Pro')?.harness, 'Mimo Desktop');
  assert.equal(builds.aliases?.['LongCat-2.5-Preview'], undefined);
  source.models.push({ ...source.models[0], model: 'Another candidate' });
  assert.equal(gameBuilds(source).length, 26);
});

test('3DGameAgentBench rejects scope, harness, duplicate, value and summary changes', () => {
  const changes: ((s: ReturnType<typeof delivery>) => void)[] = [
    s => s.tests.earlier--, s => s.version = '2.0', s => s.requests++,
    s => s.models[0].harness = 'Another agent', s => s.models[0].vendor = 'other',
    s => s.models[2] = s.models[1], s => s.models.pop(), s => s.models[0].scores.overall = 101,
    s => s.models[0].judgeModule.terra = NaN, s => s.models[1].subsystemAtomPass.ui = -1,
    s => s.average.earlierAtom += 0.03,
  ];
  for (const change of changes) {
    const s = delivery();
    change(s);
    assert.throws(() => gameBuilds(s), /Review 3DGameAgentBench/);
  }
});

type Source = Parameters<typeof quickGameResults>[0];
function quick(): Source {
  const all = [...originalRuns, ['', 'oracle', 'script'], ['', 'idle-agent', 'script']];
  const jobs = 'https://hub.harborframework.com/orgs/gstar-2026-team-project/jobs/';
  const recordings = 'https://quickgamebench.com/recordings/?';
  const names = new Map([
    ['nvidia/Nemotron-3-Nano', 'nvidia/Nemotron-3-Nano-Omni-30B-A3B-Reasoning-BF16'],
    ['tml/Inkling-2-Mini', 'thinkingmachines/Inkling-2-Mini'],
  ]);
  return {
    games: Object.entries(games).map(([name, title]) => ({ name, title })),
    rows: all.map(([model, agent, type], i) => {
      const script = type === 'script';
      const desktop = agent === 'openai-skydive';
      const clock = desktop || script ? {} : { latency: 1.234 };
      const job = jobs + i + '/trials';
      const performance = script ? Number(agent === 'oracle') : 0.5;
      const trials = desktop ? recordings + 'all' : job + (script ? '' : '?model=' + (names.get(model!) ?? model));
      return { model: model!, agent: agent!, type: type!, trials, performance, cost: desktop ? null : script ? '$0.00' : '$1.20',
        rank: script ? (performance ? 1 : all.length) : 2, ...clock,
        games: Object.fromEntries(Object.keys(games).map((name, j) => {
          const plays = [0, 0.5, 1].map((score, k) => ({ performance: score, ...clock,
            trace: (desktop ? recordings + 'id=' : job + '/') + j + '-' + k }));
          return [name, { performance, trace: plays[0].trace, ...clock, ...(!script && { plays }) }];
        })),
      };
    }),
  };
}
const read = (s: Source) => quickGameResults(s, n => gamesBoard.aliases?.[n], '2026-12-25');

test('QuickGameBench keeps the two interfaces, scores and missing latency distinct', () => {
  const s = quick();
  const { rows, tables } = read(s);
  const [desktop, sdk] = rows.filter(r => r.model === 'gpt-6.1-terra');
  assert.equal(rows.length, 20);
  assert.equal(desktop.harness, 'ChatGPT (Skydive)');
  assert.equal(sdk.harness, 'Codex SDK');
  assert.equal(desktop.cost, undefined);
  assert.equal(desktop.metrics?.latency, undefined);
  assert.equal(sdk.cost, 1.2);
  assert.equal(sdk.metrics?.latency, 1.234);
  assert.equal(sdk.metrics?.cleared, 20);
  assert.equal(sdk.metrics?.['tide-turn'], 0.5);
  const cells = tables.quickgamebench[0].rows;
  assert.equal(cells.length, 400);
  assert.equal(cells.filter(r => r.productId === 'chatgpt').length, 20);
  assert.ok(cells.filter(r => r.productId).every(r => r.setting?.startsWith('openai-skydive · ')));
  assert.deepEqual(cells[0].values, [0, 0.5, 1, null, null, null, null]);
  assert.equal(cells.find(r => r.label === 'nvidia/Nemotron-3-Nano')?.model, 'nemotron-3-nano-omni-30b-a3b');
  assert.equal(cells.find(r => r.label.includes('FP8'))?.model, undefined);
  s.rows.reverse();
  assert.deepEqual(read(s).tables, tables);
});

test('QuickGameBench stops when identities, publication links, trial data or aggregates disagree', () => {
  const changes: ((s: Source) => void)[] = [
    s => s.games[0].title = 'Changed', s => s.games.pop(), s => s.rows.pop(),
    s => s.rows[1].model = 'Another', s => s.rows[1].type = 'decision',
    s => s.rows[0].model = 'another-desktop-model',
    s => s.rows[2].agent = 'changed', s => s.rows[2].rank = 3, s => s.rows[2].cost = '$7',
    s => s.rows[2].performance = 0.51, s => s.rows[1].latency = 0, s => s.rows[0].cost = '$0.00',
    s => s.rows[1].trials = 'https://example.com/', s => s.rows[2].trials += '&extra=1',
    s => s.rows.find(r => r.model === 'nvidia/Nemotron-3-Nano')!.trials += '-Base',
    s => s.rows[1].games.circles.plays!.pop(), s => s.rows[0].games.circles.plays![0].performance = -0.01,
    s => s.rows[1].games.circles.plays![1].latency = 1, s => s.rows[0].games.circles.performance = 0.49,
    s => s.rows[1].games.circles.plays![1].trace = s.rows[1].games.circles.plays![0].trace,
  ];
  for (const change of changes) {
    const s = quick();
    change(s);
    assert.throws(() => read(s), /Review QuickGameBench/);
  }
});
