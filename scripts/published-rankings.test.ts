import test from 'node:test';
import { strict as assert } from 'node:assert';
import { csvBoard, javascriptData, mdBoard, percent, unique, value } from './lib/boards/published-rankings.ts';
import pure, { pureDocRows } from './leaderboards/puredocbench.ts';
import realcast, { realcastRows } from './leaderboards/realcast-bench.ts';
import awareness, { selfAwarenessRows } from './leaderboards/self-awareness-index.ts';
import slop, { slopRows } from './leaderboards/slop-bench-daily-dev.ts';
import need, { needRows } from './leaderboards/swe-need-bench.ts';
import poly, { polyVerifiedRows } from './leaderboards/swe-polybench-verified.ts';
import svg, { unlimitedSvgRows } from './leaderboards/unlimited-svg-bench.ts';
import { pausedBoard } from '../src/lib/source-pauses.ts';

test('the seven public feeds use the native board contract', () => {
  const boards = [pure, realcast, awareness, slop, need, poly, svg];
  assert.equal(new Set(boards.map(b => b.benchmark)).size, 7);
  for (const board of boards) {
    assert.equal(pausedBoard(board), false);
    assert.equal(new URL(board.feed).protocol, 'https:');
  }
  assert.equal(slop.costPer, 'run');
  assert.equal(awareness.costPer, 'run');
  for (const board of [slop, need, poly]) assert.equal(board.harnesses, 'system');
});

test('quoted CSV and markdown preserve positions and reject shifted cells', () => {
  assert.equal(csvBoard('a,b\r\n"1,2",3\r\n', 'a,b')[0].a, '1,2');
  for (const row of ['1', '1,2,3', '"1,2', '1,2"']) assert.throws(() => csvBoard('a,b\n' + row, 'a,b'));
  assert.throws(() => csvBoard('b,a\n1,2', 'a,b'));
  const text = '| A | B |\n|---|:---:|\n| **1** | 2 |';
  assert.deepEqual(mdBoard(text,['A','B']), [['1','2']]);
  assert.throws(() => mdBoard(text,['B','A']));
  assert.throws(() => mdBoard(text + '\n\n' + text,['A','B']));
  assert.throws(() => mdBoard(text + '\n| 3 |',['A','B']));
});

test('the readers accept JSON inside the publication wrapper and never evaluate downloaded scripts', () => {
  assert.deepEqual(javascriptData('// Generated\nconst scores = [{"v":1}];', 'const scores'), [{ v:1 }]);
  assert.throws(() => javascriptData('window.SAI = []; throw Error();', 'window.SAI'), SyntaxError);
  assert.throws(() => javascriptData('window.other = [];', 'window.SAI'));
});

test('reject missing or malformed scores and duplicate configurations', () => {
  for (const x of [null, '', ' ', 'NaN', '1,000', Infinity, true, 101, -1]) assert.throws(() => value(x));
  assert.equal(value(-1, -100), -1);
  assert.throws(() => percent('0.5'));
  const row = { model: 'A', score: 12, harness: 'X' };
  assert.equal(unique([row, { ...row, harness: 'Y' }],2).length, 2);
  assert.throws(() => unique([row, { ...row, score: 13 }],2));
  assert.throws(() => unique([row],2));
});

test('the agent table preserves model, harness, calibration and separate token units', () => {
  const models = ['One','Two','Three','Four','Five','DeepSeek-V4.1-Flash-1017<sup>†</sup>'];
  const text = [
    '### Coding Agent Evaluation (`pass@1` on 101 Tasks)',
    '| Model | Harness | Overall | Python | TS | JS | Go | Rust | Mean Tokens (In/Out) |',
    '|---|---|---|---|---|---|---|---|---|',
    ...models.map(m => '| ' + m + ' | CLI | 42.1% | 52% | 35% | 32% | 0% | 100% | 3.3M / 16k |'),
    '', 'Also serves as the fixed calibration solver',
  ].join('\n');
  const rows = needRows(text);
  assert.equal(rows[0].score, 42.1);
  assert.equal(rows[0].metrics?.inputTokens, 3300000);
  assert.equal(rows[0].tokens, 16000);
  assert.equal(rows[0].harness, 'CLI');
  assert.equal(rows[5].setting, 'Calibration solver');
  assert.equal(rows[5].model, 'DeepSeek-V4.1-Flash-1017');
  for (const [before,after] of [['101 Tasks','100 Tasks'], ['16k','16M'], ['3.3M','3.3k'], ['<sup>†</sup>',''], ['52%', '52']]) {
    assert.throws(() => needRows(text.replace(before,after)));
  }
});

test('truncated and wrong-scope reads must throw before a board can replace its last good rows', () => {
  assert.throws(() => pureDocRows('## Main Leaderboard\n', 'const leaderboardData = [];'));
  assert.throws(() => realcastRows('overall_rank,configuration\n1,X'));
  assert.throws(() => selfAwarenessRows('window.SAI = {"cats":[],"doms":[],"models":[]};'));
  assert.throws(() => slopRows('median over 25 pages', '', '', ''));
  assert.throws(() => needRows('Coding Agent Evaluation'));
  assert.throws(() => polyVerifiedRows('<div id="leaderboard-Full"><table></table></div>'));
  assert.throws(() => unlimitedSvgRows('500 images'));
});
