import assert from 'node:assert/strict';
import test from 'node:test';
import board, { readBoardGameBench } from '../../leaderboards/boardgamebench-homer-quan.ts';

const names = ['Nemotron 3 33B', 'Nemotron 3 Super', 'Gemma 4 8B'];
// Three exact prior runs supply their original setup or day. Other values are synthetic.
const recent = '| NemoChonk Nano 95B | vLLM, Spark | 70 | 35 | 35 | 0 | 0 | 35.00/70 | 50.00 | 510.0 |';
const parts = '| NemoChonk Nano 95B | 50.00 | 50.00 | 50.00 | 50.00 | 50.00 | 50.00 | 50.00 |';
const page = [
  '# BoardGameBench',
  'BRI (BoardGameBench Reasoning Index)',
  '1000 × (0.70 × weighted arithmetic mean + 0.30 × weighted geometric mean + consistency bonus)',
  '10 rounds per game (70 games per model)',
  '## Results',
  '10-round-per-game runs (70 games each) on the default curriculum',
  '| Model | Setup | Games | Wins | Losses | Draws | Forfeits | Raw Score | Normalized | BRI |',
  recent, recent.replace('NemoChonk Nano 95B', 'Muse Glimmer 1.5 30B NVFP4'),
  '| Muse Glimmer 30B NVFP4 + DFlash | Spark | 70 | 5 | 65 | 0 | 0 | 16.59/70 | 23.70 | 264.5 |',
  '| Inkling Small (Free) | OpenRouter | 70 | 2 | 67 | 1 | 3 | 15.22/70 | 21.74 | 255.2 |',
  '| LFM 2.5 2.6B (Free) | OpenRouter | 70 | 1 | 69 | 0 | 24 | 7.55/70 | 10.79 | 150.7 |',
  ...names.map(name => '| ' + name + ' | Ollama | 70 | 0 | 70 | 0 | 60 | 0.71/70 | 1.01 | 71.2 |'),
  '| Inkling 2 Mini (Q4_K_M) | Docker Model Runner | 70 | 0 | 70 | 0 | 60 | 0.71/70 | 1.01 | 71.2 |',
  'Normalized per-game scores (0–100, 10 games each)',
  '| Model | Connect Four | Gomoku | Breakthrough | Dots & Boxes | Othello 6×6 | Othello 8×8 | Hex |',
  parts, parts.replace('NemoChonk Nano 95B', 'Muse Glimmer 1.5 30B'),
].join('\n');

test('BoardGameBench keeps distinct tied runs, game columns and only the documented historical dates', () => {
  const rows = readBoardGameBench(page);
  assert.equal(rows.length, 9);
  assert.equal(rows[1].metrics?.hex, 50);
  assert.equal(rows[2].setting, 'Ollama');
  assert.equal(rows[2].model, 'Muse Glimmer 30B NVFP4 + DFlash on Spark');
  assert.deepEqual(rows.filter(r => r.date).map(r => r.date), ['2026-10-16', '2026-10-16']);
  assert.deepEqual(rows.slice(-2).map(r => [r.setting, r.score]), [['Ollama', 71.2], ['Docker Model Runner · Q4_K_M', 71.2]]);
  assert.equal(rows[1].setting, 'vLLM, Spark · NVFP4');
  assert.equal(board.aliases?.[rows[1].model], 'muse-glimmer-1-5');
  assert.equal(board.aliases?.[rows[2].model], 'muse-glimmer');
  assert.equal(board.aliases?.[rows[8].model], 'inkling-2-mini');
  const next = page.replace(recent, recent + '\n' + recent.replace('NemoChonk Nano 95B', 'Another').replace('vLLM, Spark', 'Ollama'));
  assert.equal(readBoardGameBench(next).length, 10);
  assert.deepEqual(readBoardGameBench('New introduction\n' + page.replaceAll('\n', '\r\n')), rows);
});

test('BoardGameBench rejects partial, merged, mislabelled and inconsistent measurements', () => {
  for (const [from, to] of [
    ['0.30 ×', '0.50 ×'], ['Games | Wins', 'Wins | Games'], ['70 | 35', '69 | 35'],
    ['35 | 35', '35 | 36'], ['0 | 0 | 35.00', '0 | 36 | 35.00'], ['510.0', ''], ['35.00/70', '34.50/70'],
    ['255.2', '255.3'], ['23.70', '23.71'],
    ['vLLM, Spark', 'Other'], [recent, recent + '\n' + recent], ['NemoChonk Nano 95B', 'Unknown'],
    ['Gemma 4 8B', 'Unknown'], ['Othello 6×6', 'Othello'], [parts, ''], [parts, parts + '\n' + parts],
    [parts, parts.replace('50.00', '51.00')], [parts, parts.replace('50.00', '')],
    [parts, parts + '\n' + parts.replace('NemoChonk Nano 95B', 'Mystery')],
  ]) assert.throws(() => readBoardGameBench(page.replace(from, to)), /BoardGameBench/, from);
});
