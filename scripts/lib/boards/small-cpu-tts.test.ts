import assert from 'node:assert/strict';
import { test } from 'node:test';
import board, { smallCpuTtsRows } from '../../leaderboards/small-cpu-tts.ts';

function example(n = 44) {
  const main = ['Model', 'First audio', 'Speed', 'Memory', 'WER', 'UTMOS', 'License', 'Streaming'];
  const more = ['Model', 'RTF · 1 thread', 'Max first audio · 1 thread', 'RTF · 4 threads', 'First audio · 4 threads',
    'Load time', 'Parameters', 'Languages', 'Streaming', 'Voice', 'HF repo created'];
  const table = (columns: string[], rows: string[]) =>
    '<table><tr>' + columns.map(c => '<th>' + c + '</th>').join('') + '</tr>' + rows.join('') + '</table>';
  const cell = (raw: number, shown: string) => '<td data-v="' + raw + '">' + shown + '</td>';
  const left: string[] = [], right: string[] = [];
  for (let i = 0; i < n; i++) {
    const name = i ? 'Entry ' + i : 'Phonon 13.3m (ptts)';
    const path = i ? 'author/entry-' + i : 'gradium/phonon-13.3m-en';
    const link = '<a href="https://huggingface.co/' + path + '">' + name + '</a>';
    left.push('<tr><th>' + link + "<span data-added='2026-12-16'>NEW</span></th>" +
      cell(0.046099, '46 ms') + cell(10, '10×') + cell(144.8, '145 MB') + cell(0, '0.0%') +
      cell(4.4856, '4.49') + '<td>CC-BY-NC-4.0</td><td>Yes</td></tr>');
    right.push('<tr><th>' + name + '</th>' + cell(0.1, '0.100') + cell(0.059, '59 ms') +
      cell(0.061, '0.061') + cell(0.024, '24 ms') + cell(0.057, '0.06 s') +
      '<td>13.3M + codec</td><td>en</td><td>yes</td><td>voice' + i + '</td><td>2026-12-14</td></tr>');
  }
  return table(main, left) + table(more, right.reverse());
}

test('join by label, skip badges and keep the two thread counts and zero WER separate', () => {
  const rows = smallCpuTtsRows(example());
  assert.equal(rows.length, 44);
  const row = rows[0];
  assert.equal(row.model, 'gradium/phonon-13.3m-en');
  assert.equal(row.setting, 'ptts, streaming, voice voice0');
  assert.equal(row.date, '2026-12-16');
  assert.equal(row.reportedRelease, undefined);
  assert.equal(row.score, 0.046099 * 1000);
  assert.equal(row.preserveScorePrecision, true);
  assert.deepEqual(row.metrics, { speed: 10, memoryMb: 144.8, wer: 0, utmos: 4.4856,
    rtf: 0.1, maxFirstAudioMs: 59, rtf4: 0.061, firstAudio4Ms: 24, loadSeconds: 0.057 });
  assert.deepEqual(Object.keys(row.metrics!), Object.keys(board.stats!));
  assert.deepEqual(board.exactMetrics, Object.keys(board.stats!));
});

test('refuse incomplete, duplicated, mispaired and inconsistent cells', () => {
  const html = example();
  for (const changed of [
    example(41), example(43), example(45), html.replace('>Entry 1</th>', '>Entry 2</th>'),
    html.replace('>Entry 1</a>', '>Entry 2</a>'), html.replace('Load time', 'Train time'),
    html.replace('data-v="0"', 'data-v=""'), html.replace('0.0%', '0.0'),
    html.replace('>46 ms', '>460 ms'), html.replace('>Yes<', '>No<'),
    html.replace('"0.1">0.100', '"0.2">0.200'), html.replace('>UTMOS<', '>MOS<'),
  ]) {
    assert.notEqual(changed, html);
    assert.throws(() => smallCpuTtsRows(changed), /Small CPU TTS/);
  }
});

test('cancel complete pages, shifted ranges, wrong lengths and encoded data before reading a body', async (t) => {
  const valid = { 'Content-Range': 'bytes 8666-49995/197535' };
  const cases: [number, Record<string, string>][] = [
    [200, valid],
    [206, { 'Content-Range': 'bytes 8501-47160/185454' }],
    [206, { 'Content-Range': 'bytes 8665-49994/197535' }],
    [206, { 'Content-Range': 'bytes 8666-49995/197536' }],
    [206, { ...valid, 'Content-Length': '41331' }],
    [206, { ...valid, 'Content-Encoding': 'gzip' }],
  ];
  let cancelled = 0;
  const net = t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, board.feed);
    assert.equal(init.redirect, 'error');
    const headers = new Headers(init.headers);
    assert.equal(headers.get('range'), 'bytes=8666-49995');
    assert.equal(headers.get('accept-encoding'), 'identity');
    const [status, received] = cases[cancelled];
    return { status, headers: new Headers(received),
      body: { cancel() { cancelled++; } }, arrayBuffer() { throw new Error('read outside aggregate'); } };
  });
  for (const _ of cases) await assert.rejects(board.fetch(), /review aggregate range/);
  assert.equal(net.mock.callCount(), cases.length);
  assert.equal(cancelled, cases.length);
});

test('reject a changed revision even when the byte count is identical', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array(41330),
    { status: 206, headers: { 'Content-Range': 'bytes 8666-49995/197535' } }));
  await assert.rejects(board.fetch(), /review the result revision/);
});

test('use the timing day even if a posting badge reports a different day', () => {
  const html = example().replaceAll('>Entry 1<', '>PiVo-1.4M<').replaceAll('>Entry 2<', '>Mach Boom<')
    .replaceAll('>Entry 3<', '>nano-edge-tts-standalone v2.3<');
  const rows = smallCpuTtsRows(html);
  assert.equal(rows[1].date, '2026-11-18');
  assert.equal(rows[2].date, '2026-11-11');
  assert.equal(rows[3].date, '2026-12-02');
  assert.equal(rows[4].date, undefined);
});

test('keep December additions separate from existing models and leave their measurement days unknown', () => {
  const html = example().replaceAll('>Entry 1<', '>Pokka Mini (Q8)<').replaceAll('>Entry 2<', '>BHOLE<')
    .replaceAll('>Entry 3<', '>Chotu-TTS v0.3<').replaceAll('2026-12-16', '2026-12-24');
  const rows = smallCpuTtsRows(html).slice(1, 4);
  assert.deepEqual(rows.map(r => r.model), ['Pokka Mini (Q8)', 'BHOLE', 'Chotu-TTS v0.3']);
  assert.ok(rows.every(r => r.date === undefined && r.reportedRelease === undefined));
  assert.equal(board.aliases?.['Pokka Mini (Q8)'], 'pokka-mini-1-0');
  assert.equal(board.aliases?.['Underdog Woof (Mira)'], 'underdog-woof');
});
