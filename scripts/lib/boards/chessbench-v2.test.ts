import assert from 'node:assert/strict';
import test from 'node:test';
import { chessRows, tactics } from './chessbench-v2.ts';
import board from '../../leaderboards/chessbench-v2-vora.ts';

function fixture() {
  const puzzles = Object.keys(tactics).flatMap(level => ['1200-1600', '1600-2000', '2000-2400'].flatMap(ratingBucket =>
    Array.from({ length: 10 }, (_, i) => ({ id: level + ratingBucket + i, level, ratingBucket }))));
  const models = ['low', 'high'].map(effort => ({
    id: 'example/example-' + effort, name: 'Example [' + effort + ']', updatedAt: '2026-11-13T00:00:00.000Z',
    score: 80, marks: '1'.repeat(120) + '0'.repeat(30),
    breakdown: { mateIn1: 100, mateIn2: 100, fork: 100, pin: 100, hangingPiece: 0 },
    summary: { total: 150, correct: 120, accuracy: 0.8, totalCost: effort === 'low' ? 0 : 1.2412,
      totalPromptTokens: 1500, totalCompletionTokens: 3000, totalReasoningTokens: 2361,
      avgLatencyMs: 123.4, avgCompletionTokens: 20 },
    runConfig: { reasoningEffort: effort, maxTokens: 32768, temperature: null, revealTheme: true },
  }));
  return { datasetId: 'lichess-089f2c83df37', puzzles, models, runCount: 2 };
}
type Fixture = ReturnType<typeof fixture>;
function page(edit?: (data: Fixture) => void) {
  const data = fixture();
  edit?.(data);
  const rows = ['high', 'low'].map(effort => '<tr><th>Overall rank 1 <a href="/models/example">Example</a> ' + effort +
    '</th><td>80.0%</td>' + '<td>100.0 %</td>'.repeat(4) + '<td>0.0 %</td><td>' +
    (effort === 'high' ? '$1.24' : '$0.00') + '</td><td>4,500</td></tr>');
  const header = ['# Model', 'Accuracy', 'Mate in 1', 'Mate in 2', 'Fork', 'Pin', 'Hanging', 'Cost', 'Tokens'];
  const payload = JSON.stringify({ results: data });
  const script = (s: string) => '<script>self.__next_f.push([1,' + JSON.stringify(s) + '])</script>';
  return '<table><tr><th>' + header.join('</th><th>') + '</th></tr>' + rows.join('') + '</table>' +
    script(payload.slice(0, 7)) + script(payload.slice(7));
}

test('ChessBench uses the published run IDs across ties and keeps the zero cost statistic', () => {
  const [low, high] = chessRows(page());
  assert.equal(board.retainDatedRuns, true);
  assert.equal(board.costPer, 'run');
  assert.equal(board.aliases?.['mistralai/mistral-large-4-1t-a52b'], 'mistral-large-4-le-chonk');
  assert.equal(low.model, 'example/example');
  assert.equal(low.date, '2026-11-13');
  assert.equal(low.link, 'https://www.chess-bench.com/models/example');
  assert.equal(low.cost, undefined);
  assert.equal(low.metrics?.totalCost, 0);
  assert.equal(low.metrics?.hangingPiece, 0);
  assert.equal(low.metrics?.reasoning, 2361);
  assert.equal(high.score, 80);
  assert.equal(high.cost, 1.2412);
  assert.equal(high.tokens, 20);
  assert.equal(high.setting, 'high reasoning, 32,768 tokens per turn');
});

test('ChessBench rejects a different dataset, incomplete runs and inconsistent scores', () => {
  const changes: ((data: Fixture) => void)[] = [
    d => d.datasetId = 'lichess-6df9cced576f',
    d => d.puzzles[0].id = d.puzzles[1].id,
    d => d.puzzles[2].ratingBucket = '800-1200',
    d => d.puzzles.pop(), d => d.runCount--, d => d.models.shift(),
    d => d.models[0].marks = '1'.repeat(150),
    d => d.models[0].marks = '1'.repeat(120) + '.'.repeat(30),
    d => d.models[0].breakdown.pin = 90,
    d => d.models[0].score = 81,
    d => d.models[1].summary.accuracy = 80,
    d => d.models[1].summary.total = 149,
    d => d.models[1].summary.totalPromptTokens++,
    d => d.models[1].summary.avgCompletionTokens++,
    d => d.models[0].summary.totalCost = -1,
    d => d.models[0].runConfig.revealTheme = false,
    d => d.models[0].runConfig.reasoningEffort = 'medium',
    d => d.models[0].id = d.models[1].id,
    d => d.models[0].id = 'example/different-low',
    d => d.models[0].updatedAt = '2026-02-30T00:00:00.000Z',
  ];
  for (const change of changes) assert.throws(() => chessRows(page(change)), /ChessBench/);
  for (const html of [page() + page(), page().replace('80.0%', '82.0%'), page().replace('Pin', 'Skewer'),
    page().replace('/models/example', 'https://other.invalid/models/example'), page().replace('4,500', '6,861')]) {
    assert.throws(() => chessRows(html), /ChessBench/);
  }
});
