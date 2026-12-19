import assert from 'node:assert/strict';
import test from 'node:test';
import board from '../../leaderboards/parsebench-2.ts';

const header = 'Provider,Category,Overall,Text,Formatting,Tables,Charts,Visual_Grounding,Forms,Cost_Per_Page,Verified';
const providers = ['Parser (layout)', 'Model (minimal)', 'Model (high)', 'Vision (Thinking)', 'Vision'];
function fixture(n: number) {
  return [header, ...Array.from({ length: n }, (_, i) => [
    providers[i] ?? 'Parser ' + i, i ? 'Open Weight' : 'Document Parsers',
    n === 67 ? 65 : 66, 90, 80, 70, 60, 50, n === 67 ? 40 : 46, i ? '' : '2.500', 'yes',
  ].join(','))].join('\n');
}
const old = fixture(67);
const newer = fixture(69);
const base = 'https://raw.githubusercontent.com/run-llama/ParseBench/';
const pin = base + 'abddf6d9efc22fd5cfcf6921e88a4f462549707f/leaderboard-v2.csv';
const reviewed = base + '09780b9130c55c89f9973491929803cdf09fee96/leaderboard-v2.csv';
const current = base + 'main/leaderboard-v2.csv';

test('ParseBench 2 keeps the 67 earlier scores and checks for changes to the 69 rescored results', async t => {
  const requests: string[] = [];
  const files: Record<string, string> = { [pin]: old, [reviewed]: newer, [current]: newer };
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    requests.push(url);
    return new Response(files[url]);
  });
  const rows = await board.fetch();
  assert.equal(board.feed, pin);
  assert.deepEqual(requests.sort(), Object.keys(files).sort());
  assert.equal(rows.length, 67);
  assert.equal(rows[0].score, 65);
  assert.equal(rows[0].model, 'Parser (layout)');
  assert.equal(rows[0].cost, 0.025);
  assert.equal(rows[0].verified, true);
  assert.deepEqual(rows[0].metrics, { Text: 90, Formatting: 80, Tables: 70, Charts: 60,
    Visual_Grounding: 50, Forms: 40, Cost_Per_Page: 0.025 });
  assert.equal(rows[1].open, true);
  assert.equal(rows[1].cost, undefined);
  assert.ok(!Object.hasOwn(rows[1].metrics!, 'Cost_Per_Page'));
  assert.deepEqual(rows.slice(1, 5).map(r => [r.model, r.setting]),
    [['Model', 'minimal'], ['Model', 'high'], ['Vision', 'thinking'], ['Vision', undefined]]);
  for (const next of [old, newer.replace(',46,', ',45,'), fixture(70)]) {
    files[current] = next;
    await assert.rejects(board.fetch(), /scorer and dataset/);
  }
});

test('ParseBench 2 rejects changed coverage, identities, labels, dimensions and invalid numbers', async t => {
  let previous = old;
  t.mock.method(globalThis, 'fetch', async (url: string) => new Response(url === pin ? previous : newer));
  for (const invalid of [
    fixture(66), fixture(68), old.replace('Forms', 'Other'), old.replace('Parser (layout)', ' '),
    old.replace('Model (high)', 'Model (MINIMAL)'), old.replace('Document Parsers', 'Other'),
    old.replace(',yes', ',no'), old.replace(',65,', ',,'), old.replace(',65,', ',101,'),
    old.replace(',40,', ', ,'), old.replace(',70,', ',NaN,'), old.replace(',50,', ',-1,'),
    old.replace('2.500', '-1'), old.replace('2.500', 'free'),
  ]) {
    previous = invalid;
    await assert.rejects(board.fetch(), /ParseBench 2/);
  }
  previous = old.replace(',65,', ',0,').replace('2.500', '0');
  const [first] = await board.fetch();
  assert.equal(first.score, 0);
  assert.equal(first.cost, 0);
});
