import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { LANGUAGE_SPECS, OPEN_TTS_FEED, OPEN_TTS_URL } from './open-tts.ts';
import { decodeGrid, editionTables, openTtsEdition, parseGrid, type Grid } from './open-tts-edition.ts';

function fixture(all: boolean, clone: boolean): Grid {
  const headers = ['Rank', 'Model', ...(all ? ['Coverage'] : []), 'Average ER ⬇️', ...(all ? [] : ['Samples']),
    'Average RTFx ⬆️', ...(all ? ['KOMOS (ko) ⬆️'] : []), 'UTMOS (en) ⬆️', ...(clone ? ['Average SIM ⬆️'] : []),
    ...(all ? LANGUAGE_SPECS.flatMap(([flag, , type]) => [flag + ' ' + type, flag + ' samples']) : []),
    'Size (B)', 'Checkpoint Size (GB)', 'License', '# languages', 'Voice cloning', 'Batch inference', 'Transformers'];
  const data = [true, false].map(full => {
    const label = full ? 'group/system' : 'group/system (Mini)';
    const link = '<a target="_blank" href="https://huggingface.co/group/system">' + label + '</a><span>NEW</span>';
    const rate = full ? 5 : 0;
    const cells = [all ? (full ? 1 : null) : (full ? 2 : 1), link, ...(all ? [full ? '36/36' : '1/36'] : []), rate,
      ...(all ? [] : ['']), 11, ...(all ? [full ? 4 : null] : []), 4.2, ...(clone ? [72.41] : []),
      ...(all ? LANGUAGE_SPECS.flatMap((_, i) => [full || i === 0 ? rate : null, '']) : []),
      0.81, 1.2, 'apache-2.0', '646', '✅', '✅', '—'];
    return cells;
  });
  return { headers, data: all ? data : data.reverse() };
}

test('a lower partial mean stays out of the 36-language ranking in both voice modes', () => {
  for (const clone of [false, true]) {
    const all = parseGrid(fixture(true, clone), 'all', clone);
    const en = parseGrid(fixture(false, clone), 'en', clone);
    const { rows, tables } = editionTables(all, en, clone, label => label === 'group/system' ? 'system' : undefined, '2026-12-24');
    assert.deepEqual(rows.map(r => [r.model, r.score, r.setting]), [['group/system', 5, clone ? 'Voice cloning' : 'Fixed voice']]);
    assert.equal(rows[0].metrics?.languagesScored, 36);
    assert.equal(rows[0].metrics?.averageSim, clone ? 72.41 : undefined);
    assert.equal(tables.length, 5);
    assert.equal(tables[0].rows[0].label, 'group/system (Mini)');
    assert.equal(tables[0].rows[0].model, undefined);
    assert.deepEqual(tables[0].rows[0].values.slice(0, 2), [1, 0]);
    assert.deepEqual(tables[1].rows[1].values.slice(0, 2), [1, 0]);
    assert.ok(tables[1].columns.every(c => c.kind === 'stat' && c.better === null));
    assert.ok(tables.slice(2).every(t => t.rows.length === 1 && t.rows[0].model === 'system'));
    assert.equal(tables.slice(2).flatMap(t => t.columns).length, 35);
  }
});

test('reject unexpected ranks, coverage, names, links, missing cells, malformed rates and column changes', () => {
  for (const change of [
    (g: Grid) => { g.data[1][0] = 2; },
    (g: Grid) => { g.data[0][0] = null; },
    (g: Grid) => { g.data[1][2] = '36/36'; },
    (g: Grid) => { g.data[0][1] = g.data[1][1]; },
    (g: Grid) => { g.data[0][1] = '<a href="https://example.org/model">group/system</a>'; },
    (g: Grid) => { g.data[0].pop(); },
    (g: Grid) => { g.data[0][3] = '0'; },
    (g: Grid) => { g.data[0][3] = 101; },
    (g: Grid) => { g.data[0][7] = null; },
    (g: Grid) => { g.headers[1] = 'Dataset'; },
  ]) {
    const grid = fixture(true, false);
    change(grid);
    assert.throws(() => parseGrid(grid, 'all', false), /Open TTS/);
  }
});

test('English entries must match the English cells in the multilingual export', () => {
  const all = parseGrid(fixture(true, false), 'all', false);
  const en = parseGrid(fixture(false, false), 'en', false);
  const read = () => editionTables(all, en, false, () => undefined, '2026-12-24');
  en[0].score = 0.1;
  assert.throws(read, /English results/);
  en.pop();
  assert.throws(read, /English coverage/);
});

test('Gradio NaN means missing, while strings and numeric zeros survive', () => {
  const body = '[{"value":{"headers":["Label","Rate","A"],"data":[["NaN",NaN,0]]}}]';
  const stream = 'event: heartbeat\ndata: null\n\nevent: complete\r\ndata: ' + body + '\r\n';
  assert.deepEqual(decodeGrid(stream).data, [['NaN', null, 0]]);
  assert.throws(() => decodeGrid('event: error\ndata: null\n'), /incomplete/);
  assert.throws(() => decodeGrid('event: complete\ndata: [{}]\n'), /structure/);
});

test('dated tables use the right tests, version, links and independent keys', async (t) => {
  function digest(clone: boolean) {
    const all = parseGrid(fixture(true, clone), 'all', clone);
    const en = parseGrid(fixture(false, clone), 'en', clone);
    return createHash('sha256').update(JSON.stringify([all, en])).digest('hex');
  }
  const pins = { fixed: digest(false), cloning: digest(true) };
  const event = 'a'.repeat(32);
  const calls: unknown[][] = [];
  let value: Grid;
  t.mock.method(globalThis, 'fetch', async (address: string, options: RequestInit) => {
    if (address === OPEN_TTS_FEED && options.method === 'POST') {
      const { data } = JSON.parse(String(options.body));
      calls.push(data);
      value = fixture(data[4].length === 36, data[6]);
      return Response.json({ event_id: event });
    }
    assert.equal(address, OPEN_TTS_FEED + '/' + event);
    return new Response('event: complete\ndata: ' + JSON.stringify([{ value }]) + '\n');
  });
  const names = LANGUAGE_SPECS.map(([flag, name]) => flag + ' ' + name);
  const tests = ['Seed-TTS', 'CV3-Eval', 'MiniMax', 'Neyshekar', 'ZTTS2-Mini-clean'];
  const keys = new Set<string>();
  for (const [minor, patch, date] of [
    [8, '1.8.2', '03-12-2026'], [9, '1.9.2', '15-12-2026'],
    [10, '1.10.1', '18-12-2026'], [11, '1.11.1', '23-12-2026'],
  ] as const) {
    const board = openTtsEdition(minor, pins);
    const id = 'open-tts-leaderboard-1-' + minor;
    assert.equal(board.benchmark, id);
    assert.equal(board.url, OPEN_TTS_URL + '?version=' + patch);
    const snapshot = await board.fetchWithTables!(() => undefined, '2026-12-24');
    const selected = minor === 8 ? tests : [...tests, 'Gradium-hard'];
    assert.deepEqual(calls.splice(0), [false, true].flatMap(clone => [names, names.slice(0, 1)].map(langs =>
      [date, '', 35.3, 57, langs, selected, clone, [], 0, 'all'])));
    assert.deepEqual(snapshot.rows.map(r => r.setting), ['Fixed voice', 'Voice cloning']);
    const tables = snapshot.tables[id];
    assert.equal(tables.length, 10);
    for (const table of tables) {
      assert.ok(!keys.has(table.key) && table.key.startsWith('open-tts-1' + minor + '-'));
      keys.add(table.key);
      assert.equal(table.source, board.url);
      assert.ok(table.locator.includes('version ' + patch + ','));
      if (table.key.includes('-english-')) assert.equal(table.condition.includes('Gradium'), minor !== 8);
    }
  }
  // A change confined to the second mode must invalidate the entire read.
  await assert.rejects(openTtsEdition(8, { ...pins, cloning: pins.fixed }).fetch(), /Review the Open TTS 1\.8\.2 results/);
  await assert.rejects(openTtsEdition(11, { ...pins, fixed: pins.cloning }).fetch(), /Review the Open TTS 1\.11\.1 results/);
});
