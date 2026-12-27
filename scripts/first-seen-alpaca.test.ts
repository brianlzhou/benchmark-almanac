import assert from 'node:assert/strict';
import test from 'node:test';
import { newPosts, rowKey, snapshot, updateLedger, type Ledger } from './first-seen.ts';
import board, { alpacaModel } from './leaderboards/alpacaeval-2-0.ts';

const id = 'alpacaeval-2-0';
const url = 'https://tatsu-lab.github.io/alpaca_eval/';
const feed = 'https://raw.githubusercontent.com/tatsu-lab/alpaca_eval/main/docs/data_AlpacaEval_2/' +
  'weighted_alpaca_eval_gpt4_turbo_leaderboard.csv (length_controlled_winrate, all submission groups)';
const outputs = (name: string) => 'https://github.com/tatsu-lab/alpaca_eval/blob/main/results/' + name + '/model_outputs.json';

test('AlpacaEval checks both links for abbreviated Instruct names', () => {
  for (const [name, folder, model] of [
    ['Mistral 7B v0.3', 'Mistral-7B-Instruct-v0.3', 'mistral-7b-instruct-v0-3'],
    ['Mistral 7B v0.2', 'Mistral-7B-Instruct-v0.2', 'mistral-7b-instruct-v0-2'],
    ['Mixtral 8x7B v0.1', 'Mixtral-8x7B-Instruct-v0.1', 'mixtral-8x7b-instruct-v0-1'],
  ]) {
    const project = 'https://huggingface.co/mistralai/' + folder;
    const label = alpacaModel(name, project, outputs(folder));
    assert.equal(board.aliases?.[label], model);
    assert.throws(() => alpacaModel(name, project, outputs('other')), /AlpacaEval/);
    assert.throws(() => alpacaModel(name, '', outputs(folder)), /AlpacaEval/);
  }
  assert.equal(board.aliases?.['Falcon 7B Instruct'], undefined);
  assert.equal(board.aliases?.['Falcon 40B Instruct'], 'falcon-40b-instruct');
});

test('AlpacaEval disambiguates only the documented GPT-3.5 and Vicuna releases', () => {
  const project = 'https://huggingface.co/lmsys/vicuna-13b-delta-v1.1';
  assert.equal(alpacaModel('GPT-3.5', '', outputs('gpt35_turbo_instruct')), 'GPT-3.5 Turbo Instruct');
  assert.equal(alpacaModel('GPT-3.5', '', outputs('other')), 'GPT-3.5');
  assert.equal(alpacaModel('Vicuna 13B', project, ''), 'vicuna-13b-v1.1');
  assert.equal(alpacaModel('Vicuna 13B', project + '-other', ''), 'Vicuna 13B');
  assert.equal(alpacaModel('Vicuna 13B v1.5', project, ''), 'Vicuna 13B v1.5');
});

type Row = Parameters<typeof snapshot>[0]['rows'][number];
const setting = 'community; best-of-16';
const first = '2026-11-18';
const today = '2026-12-27';
test('AlpacaEval carries both original PairRM dates only for the same submissions', () => {
  for (const [from, to, priorDay, day, folder, score, winRate, length] of [
    ['yi-34b', 'yi-34b-chat', '2023-11-02', '2023-11-23', 'pairrm-Yi-34B-Chat', 28.81, 31.241, 2195],
    ['~Tulu 2+DPO 70B', 'tulu-2-dpo-70b', null, '2023-11-12', 'pairrm-tulu-2-70b', 21.43, 18.639, 1607],
  ] as const) {
    const models = [{ id: to, released: day }, ...(priorDay ? [{ id: from, released: priorDay }] : [])];
    const snap = (rows: Row[], others: Row[] = [], src = feed) => snapshot({ boards: { [id]: { url, feed: src } }, rows, others }, models);
    const row = (entry: string, release: string | null): Row =>
      [id, entry.replace(/^~/, ''), setting, 'PairRM', score, release, null, null, { winRate, length },
        { link: outputs(folder), models: [entry, '~PairRM 0.4B'] }];
    const old = row(from, priorDay), next = row(to, day);
    const before = priorDay ? snap([old]) : snap([], [old]);
    const cur = snap([next]);
    const ledger: Ledger = { about: '', since: '2026-11-08', updated: first, columns: [], boards: {},
      rows: [[id, from, setting, 'PairRM', first]] };
    assert.deepEqual(updateLedger(ledger, before, cur, today).rows, []);
    assert.deepEqual(ledger.rows, [[id, from, setting, 'PairRM', first], [id, to, setting, 'PairRM', first]]);
    const key = rowKey(id, to, setting, 'PairRM');
    for (const [index, value] of [[4, score + 1], [5, first], [8, { winRate, length: length + 1 }],
      [9, { link: outputs(folder), models: [to, '~Other'] }], [9, { link: outputs('other'), models: [to, '~PairRM 0.4B'] }]] as const) {
      const changed = structuredClone(next);
      changed[index] = value;
      assert.deepEqual(newPosts(before, snap([changed]), new Set()).rows, [key]);
    }
    for (const bad of [snap([next, next]), snap([next], [], url), priorDay ? snap([next, old]) : snap([next], [old])]) {
      assert.deepEqual(newPosts(before, bad, new Set()).rows, [key]);
    }
  }
});
