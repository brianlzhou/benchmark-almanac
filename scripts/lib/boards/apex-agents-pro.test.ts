import test from 'node:test';
import assert from 'node:assert/strict';
import board, { parseApexPro } from '../../leaderboards/apex-agents-pro.ts';

function sample() {
  const pages = Array.from({ length: 13 }, (_, i) => 'Page ' + (i + 1));
  pages[0] = 'December 2026';
  pages[6] = '      Model  Public Rank Private Rank Δ';
  pages[11] = 'Table 4. Results on the APEX-Agents Pro public set (100 tasks)\n      Model Setting Critical Criteria (%)';
  pages[12] = 'Table 5. Average tokens and cost per run on the public set,\nModel Score (%) Tokens (M) Cost ($)';
  for (let i = 1; i <= 17; i++) {
    const label = 'Model ' + i;
    const score = (70 - i).toFixed(1);
    const effort = ['Max', 'High', 'xHigh'][i % 3];
    pages[6] += '\nleft  ' + label + ' ' + score + ' ± 4.0 ' + i + ' ' + score + ' ± 3.0 ' + i + ' 0.0 ± 5.0';
    pages[11] += '\nleft  ' + label + ' ' + effort + ' ' + score + ' ± 4.0';
    pages[12] += '\n' + label + ' ' + score + ' 10.25 0.07';
  }
  return pages.join('\f');
}

test('APEX-Agents Pro keeps public results, per-attempt units and the paper harness', () => {
  const rows = parseApexPro(sample());
  assert.equal(rows.length, 17);
  assert.deepEqual(rows[0], {
    model: 'Model 1', score: 69, setting: 'High', harness: 'ReAct Toolbelt', trials: 4, cost: 0.07,
    metrics: { publicMargin: 4, privateMargin: 3, privateScore: 69, totalTokensMillions: 10.25 },
  });
  assert.equal(board.static, 'paper');
  assert.equal(board.benchmark, 'apex-agents-pro');
  assert.deepEqual(board.reference, ['ReAct Toolbelt']);
  assert.equal(board.measures?.privateScore, 'private');
  assert.equal(board.url, board.feed + '#page=12');
});

test('a rounded difference can disagree by a tenth with rounded scores', () => {
  const text = sample().replace('69.0 ± 3.0 1 0.0', '69.1 ± 3.0 1 −0.2');
  const row = parseApexPro(text)[0];
  assert.equal(row.score, 69);
  assert.equal(row.metrics?.privateScore, 69.1);
});

test('reject edition, sample, attribution, unit, count, sign and rank drift', () => {
  const text = sample();
  for (const [from, to] of [
    ['December 2026', 'January 2027'], ['APEX-Agents Pro', 'APEX-Agents 1.1'],
    ['public set (100', 'private set (100'], ['Tokens (M)', 'Tokens (K)'], ['Cost ($)', 'Cost (EUR)'],
    ['Model 4 High', 'Model 4 Low'], ['Model 5', 'Another model'],
    ['Model 3 67.0 10.25 0.07', ''], ['Model 6 64.0 10.25 0.07', 'Model 6 63.9 10.25 0.07'],
    ['0.0 ± 5.0', '+0.3 ± 5.0'], ['69.0 ± 4.0', '69.0 ± 4.1'],
    ['3.0 2 0.0', '3.0 1 0.0'], ['4.0 2 68.0', '4.0 1 68.0'],
    ['10.25', '10.2'], ['0.07', '-0.07'], ['0.07', '0.00'],
  ]) {
    assert.ok(text.includes(from));
    assert.throws(() => parseApexPro(text.replace(from, to)), /needs review/, from);
  }
  assert.throws(() => parseApexPro(text.replaceAll('Model 16 ', 'Model 15 ')), /needs review/);
  assert.throws(() => parseApexPro(text + '\nModel 18 52.0 10.25 0.07'), /needs review/);
});

test('the reader rejects a different PDF before extraction', async t => {
  const fake = t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, board.feed);
    assert.equal(init.redirect, 'error');
    return new Response('%PDF-1.7 fake');
  });
  await assert.rejects(board.fetch(), /PDF edition/);
  assert.equal(fake.mock.callCount(), 1);
});
