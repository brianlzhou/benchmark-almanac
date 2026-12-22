import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chessName, chessFile, chessHeader, chessData, retainsChess } from './epoch-precision-chess.ts';
import { epochSecondaryMetrics } from './epoch-mapping.ts';

const header = { benchmark: chessName, source_file: '', score_column: '', release_date: '2026-12-18', in_eci: 'False', scale: '1.0', superseded_by: '' };
const groups = Array.from({ length: 30 }, (_, i) => 'Model ' + i);
const versions = groups.map((model_group, i) => ({ model_group, model_version: 'v' + i, date: '2026-02-02' }));
const data = versions.map((v, i) => ({
  'Model version': v.model_version, 'Release date': v.date, id: 'row' + i,
  mean_score: '117.2', 'Best score (across scorers)': '0.09', stderr: '10.5',
}));

test('Precision Chess accepts the empty mapping and only the published centipawn column', () => {
  assert(chessHeader(header));
  assert(chessHeader({ ...header, source_file: chessFile, score_column: 'mean_score' }));
  for (const change of [{ source_file: 'chess_puzzles.csv' }, { score_column: 'Best score (across scorers)' },
    { release_date: '2026-12-20' }, { in_eci: 'True' }, { scale: '100' }, { superseded_by: 'New test' }])
    assert(!chessHeader({ ...header, ...change }));
  assert.deepEqual(epochSecondaryMetrics(chessName, data[0]), { standardError: 10.5 });
});

test('Precision Chess requires each published row, unambiguous groups, valid dates and numeric standard errors', () => {
  assert(chessData(data, versions, groups));
  assert(!chessData(data.slice(1), versions, groups));
  assert(!chessData(data, versions.slice(1), groups));
  assert(!chessData(data, [...versions, versions[0]], groups));
  assert(!chessData(data, versions, groups.slice(1)));
  assert(!chessData(data, versions, [...groups, groups[0]]));
  for (const change of [{ id: 'row1' }, { 'Model version': 'v1' }, { 'Model version': 'unknown' },
    { 'Release date': '2026-02-01' }, { mean_score: '' }, { mean_score: '-1' }, { stderr: '' }, { stderr: 'NaN' }])
    assert(!chessData([{ ...data[0], ...change }, ...data.slice(1)], versions, groups));
});

test('Precision Chess keeps the previous release on replacement, duplicate, loss or measurement drift', () => {
  const a = ['precision-chess', 'model-a', 'high', null, 117.2, '2026-02-02', { standardError: 10.5 }, 'epoch', null];
  const b = [...a]; b[1] = 'model-b';
  const c = [...a]; c[1] = 'model-c';
  assert(retainsChess([a, b], [b, a, c], 3));
  assert(!retainsChess([a, b], [a, c], 2));
  assert(!retainsChess([a, b], [a, b, a], 3));
  assert(!retainsChess([a, b], [a], 2));
  assert(!retainsChess([a, a], [a, b], 2));
  assert(!retainsChess([], [], 0));
  for (const [i, v] of [[2, 'low'], [4, 0.09], [5, '2026-02-03'], [6, { standardError: 1 }]] as const) {
    const changed = a.slice();
    changed[i] = v;
    assert(!retainsChess([a], [changed], 1));
  }
});
