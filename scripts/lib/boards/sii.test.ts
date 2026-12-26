import assert from 'node:assert/strict';
import test from 'node:test';
import mol, { molDiscoveryRatings } from '../../leaderboards/moldiscoverybench.ts';
import sciopt, { parseSciOpt } from '../../leaderboards/sciopt.ts';
import { tables } from '../html.ts';
import { aggregates } from './sii.ts';

const row = (values: string[]) => '<tr>' + values.map(v => '<td>' + v + '</td>').join('') + '</tr>';
const table = (rows: string[][]) => '<table>' + rows.map(row).join('') + '</table>';
const participant = (name: string, lab = '') => '<span class="model">' + name + '</span> ' + lab;

function optPage() {
  const agents = [
    ['GPT 6.3 Astra', 'OpenAI'], ['Claude Opus 5.6', 'Anthropic'], ['GPT 6.2 Astra', 'OpenAI'],
    ['Gemini 4 Neon', 'Google'], ['Claude Fable 5.2', 'Anthropic'], ['GPT 6.2 Sol', 'OpenAI'],
    ['Claude Opus 5.5', 'Anthropic'], ['Claude Sonnet 5.5', 'Anthropic'],
    ['DeepSeek v4.1 Flash 1214', 'DeepSeek'], ['DeepSeek v4.1 Flash 1017', 'DeepSeek'],
  ].map(([name, lab], i) => ({ label: participant(name, lab), rating: String(1112 - i * 10) }));
  const at = (i: number) => String(i + 1);
  const reverse = agents.slice().reverse();
  return '<dl class="kpis">Tasks 124 Fields 39 Agents 10 Programs graded 1000</dl>' +
    '<section id="leaderboard">One four-hour run per task, every model at reasoning effort xhigh, no web access. 95% interval over tasks ' +
    table([['#', 'Agent', 'SII anchor = 1000', '95% interval', 'Mean score'],
      ...agents.map(({ label, rating }, i) => [at(i), label, rating, '990–1154', '1.03'])]) +
    table([['#', 'Agent', 'Cost of a run US$, list price; cheapest first', 'SII'],
      ...reverse.map(({ label, rating }, i) => [at(i), label, '$' + at(i) + '.01', rating])]) +
    table([['#', 'Agent', 'Minutes used of 240 median run; fastest first', 'SII'],
      ...reverse.map(({ label, rating }, i) => [at(i), label, at(i) + ' min', rating])]) +
    table([['#', 'Agent', 'SII', 'Math. and computing 24 tasks', 'Physical 21 tasks', 'Chemistry and materials 9 tasks',
      'Earth and environment 16 tasks', 'Biological 12 tasks', 'Engineering 24 tasks', 'Medical 12 tasks', 'Social and humanities 6 tasks'],
      ...agents.map(({ label, rating }, i) => [at(i), label, rating, '1212', '1026', '975', '1068', '1200', '1196', '1125', String(996 - i)])]) +
    '</section>';
}

test('SciOpt joins the cost and time rankings by agent and retains all independent ratings', () => {
  const page = optPage();
  const results = parseSciOpt(page);
  assert.equal(results.length, 10);
  assert.equal(results[0].cost, 10.01);
  assert.deepEqual(results[0].metrics, {
    mean: 1.03, minutes: 10, math: 1212, physical: 1026, chemistry: 975, earth: 1068,
    biological: 1200, engineering: 1196, medical: 1125, social: 996,
  });
  assert.deepEqual(results[1].models, ['Claude Opus 5.6', 'Claude Opus 5.5', 'Claude Opus 5']);
  assert.equal(sciopt.aliases?.[results[8].model], 'deepseek-v4-1-flash-1214');
  assert.equal(sciopt.aliases?.[results[9].model], 'deepseek-v4-1-flash-1017');
  assert.equal(parseSciOpt(page.replaceAll('>1112<', '>1113<'))[0].score, 1113);
});

test('SciOpt refuses changes to coverage, setting, participants, intervals and units', () => {
  const page = optPage();
  for (const [before, after] of [
    ['Tasks 124', 'Tasks 123'], ['xhigh', 'low'], ['anchor = 1000', 'anchor = 900'], ['median run', 'mean run'],
    ['990–1154', '990–995'], ['>1112<', '>1122<'], ['>1.03<', '><'], ['$10.01', '?'], ['10 min', '241 min'],
    ['GPT 6.2 Sol', 'GPT 6.3 Astra'], ['Gemini 4 Neon', 'Gemini 4'], ['Anthropic', 'Google'],
    ['Biological 12 tasks', 'Biological 14 tasks'], ['>1125<', '>–<'], ['>975<', '>97.5%<'],
  ]) {
    const changed = page.replace(before, after);
    assert.notEqual(changed, page);
    assert.throws(() => parseSciOpt(changed), /SciOpt/, before);
  }
});

test('MolDiscoveryBench uses only the nine rated systems, with a distinct denominator for counts', () => {
  const names = ['GPT 6.3 Astra', 'Muse Wonder 1.0', 'Claude Sonnet 5.5', 'Gemini 4 Carbon', 'Gemini 4 Hydrogen',
    'Gemini 4 Neon', 'Kimi K3.1 Pro', 'DeepSeek v4.1 Flash', 'GLM 5.4'];
  const html = table([['#', 'Agent', 'SII anchor = 1000', '95% interval', 'Cleared of 100', 'Timed out of 100 runs'],
    ...names.map((name, i) => [String(i + 1), participant(name), String(1010 - i), '950–1050', '12', i ? '34%' : '0%'])]);
  const parse = (s: string) => molDiscoveryRatings(tables(s)[0]);
  const rows = parse(html);
  assert.equal(rows.length, 9);
  assert.equal(mol.aliases?.[rows[1].model], 'muse-wonder-full');
  assert.equal(mol.aliases?.[rows[7].model], 'deepseek-v4-1-flash-1017');
  assert.deepEqual(rows[0].metrics, { cleared: 12, timeout: 0 });
  assert.equal(rows[7].harness, 'Claude Code');
  for (const [from, to] of [['of 100', 'of 98'], ['34%', ''], ['34%', '120%'], ['950–1050', '950–999'],
    ['GLM 5.4', 'GLM 6'], ['Gemini 4 Neon', 'Gemini 4 Carbon']]) {
    assert.throws(() => parse(html.replace(from, to)), /MolDiscoveryBench/);
  }
});

test('the summary reader stops at the first leaderboard and rejects revised fixed editions', async t => {
  const board = '<section id="leaderboard"><table><tr><td>1234</td></tr></table></section>';
  t.mock.method(globalThis, 'fetch', async () => new Response(board + '<section id="tasks">unrelated</section>',
    { headers: { 'content-type': 'text/html' } }));
  assert.equal(await aggregates(mol.url, 'ratings'), board);
  await assert.rejects(mol.fetch(), /review changed/);
  await assert.rejects(sciopt.fetch(), /aggregate sections/);
});
