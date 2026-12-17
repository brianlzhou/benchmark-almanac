import test from 'node:test';
import assert from 'node:assert/strict';
import october, { octoberRows } from '../../leaderboards/omi-medical-speech-benchmark.ts';
import december, { decemberRows } from '../../leaderboards/omi-medical-speech-benchmark-2026-12.ts';

function archive() {
  const grid = (live: boolean) => {
    const m = live ? 'final latency' : 'response';
    const h = ['#', 'Model', 'Medical WER ↓', 'WER ↓', 'Drug errors ↓', 'Dose / unit matches ↑', 'Dose / unit errors ↓',
      'Dose precision ↑', 'Dose F1 ↑', 'Median ' + m + ' ↓', 'p95 ' + m + ' ↓', 'Timing n'];
    const cell = (values: string[]) => '<tr>' + values.map(v => '<td>' + v + '</td>').join('') + '</tr>';
    const body = Array.from({ length: live ? 13 : 21 }, (_, i) => {
      if (!live && i === 1) return '';
      const model = live ? 'API ' + i : ({ 0: 'Omi Medical v1.1', 2: 'Voxtral Small Transcribe 3' }[i] ?? 'API ' + i);
      return cell([String(i + 1), model, '0.87% 25 / 2,872', '5.77%', '0.23% 1 / 442', '96.81% 91 / 94',
        '3.19% 3 / 94', '98.91%', '97.85%', live ? '86 ms' : '131 ms', '1,222 ms', live ? '199' : '200']);
    });
    return '<table>' + cell(h) + body.join('') + '</table>';
  };
  const version = { edition: '2026-10-18.1', base_edition: '2026-09-26.1', suite: '2.0.0',
    word_references: 63815, recordings: 1513, audio_hours: 7.2096, dosage_panel: '1.1' };
  return '<script id="benchmark-data" type="application/json">' + JSON.stringify(version) + '</script>' + grid(true) + grid(false);
}

test('Omi October identifies the two tracks by headers and preserves the retired batch score', () => {
  const rows = octoberRows(archive());
  assert.equal(rows.length, 34);
  assert.equal(rows[0].setting, 'batch');
  assert.equal(rows[0].metrics!.latencyP95, 1.222);
  assert.equal(rows[0].metrics!.doseMatches, 91);
  assert.equal(rows[21].setting, 'realtime');
  assert.equal(rows[21].metrics!.latency, 0.086);
  assert.equal(rows[21].metrics!.timingSamples, 199);
  const old = rows[1];
  assert.deepEqual([old.model, old.score, old.metrics!.doseF1, old.metrics!.timingSamples, old.metrics!.latency],
    ['Omi Medical-1 Flash', 1.04, 97.33, 0, undefined]);
});

test('Omi October rejects edition changes, missing ranks, incompatible counts, ambiguous tracks and bad times', () => {
  const page = archive();
  for (const [before, after] of [
    ['2026-10-18.1', '2026-12'], ['1513', '1400'], ['63815', '62000'], ['2.0.0', '2.0.1'], ['1 / 442', '1 / 441'], ['25 / 2,872', '27 / 2,872'],
    ['<td>3</td>', '<td>2</td>'], ['p95 final latency', 'p95 response'], ['86 ms', '86 s'], ['1,222 ms', '85 ms'],
    ['Omi Medical v1.1', 'API Y'], ['Voxtral Small Transcribe 3', 'API X'], ['API 3', 'API 4'], ['199', '201'], ['97.85%', '97.85% extra'],
  ]) {
    assert.notEqual(page.replace(before, after), page);
    assert.throws(() => octoberRows(page.replace(before, after)));
  }
  assert.throws(() => octoberRows(page + page), /edition/);
  assert.throws(() => octoberRows('<template>' + page + '</template>'));
});

type Mode = Record<string, { hours: number; metrics: Record<string, { rows: [string, number][] }> }>;
function dataset() {
  function mode(count: number): Mode {
    return Object.fromEntries(Object.entries({ all: 10.8, speech: 4.9, dictation: 2, conversations: 3.7 }).map(([set, hours], i) => [
      set, { hours, metrics: Object.fromEntries(['wer', 'mwer', 'drug', 'numunit', 'dose'].map((k, j) => {
        const rows = Array.from({ length: count }, (_, n): [string, number] => ['API ' + n, i * 20 + j + n]);
        return [k, { rows: j % 2 ? rows.reverse() : rows }];
      })) },
    ]));
  }
  return { batch: mode(11), live: mode(10), speed: {
    batch: Array.from({ length: 10 }, (_, n) => ['API ' + n, 1.9, 11.02, 46.4]),
    live: Array.from({ length: 8 }, (_, n) => ['API ' + n, 369, 602]),
  } };
}
const code = (data: ReturnType<typeof dataset>) =>
  '/* Omi private medical speech benchmark, December 2026. Error rates in %, lower is better. */\nwindow.OMI_BENCH = ' + JSON.stringify(data) + ';';

test('Omi December joins all 420 rates by exact name and preserves independent time units and missing speeds', () => {
  const rows = decemberRows(code(dataset()));
  assert.equal(rows.length, 21);
  assert.equal(rows[0].score, 0);
  assert.equal(rows[0].metrics!.mwer, 1);
  assert.equal(rows[0].metrics!.dictation_dose, 44);
  assert.equal(rows[0].metrics!.conversations_numunit, 63);
  assert.equal(rows[0].metrics!.throughput, 46.4);
  assert.equal(rows[0].metrics!.latencyP95, 11.02);
  assert.equal(rows[11].metrics!.latencyP95, 0.602);
  assert.equal(rows[11].metrics!.latency, 0.369);
  assert.equal(rows.filter(r => r.metrics!.latency === undefined).length, 3);
  assert.equal(Object.keys(december.parts!).length, 15);
  assert.equal(Object.keys(december.stats!).length, 7);
});

test('Omi December rejects executable suffixes and malformed, extra or mismatched measurements', () => {
  const raw = code(dataset());
  for (const invalid of [
    raw + ' throw new Error();', raw.replace('December 2026', 'January 2027'), raw.replace('10.8', '7.2'),
    raw.replace('API 0', 'API 1'), raw.replace('API 0', 'API X'), raw.replace('1.9,11.02', '1.9,1.04'),
    raw.replace('369,602', '369,null'), raw.replace('["API 0",0]', '["API 0",-1]'),
    raw.replace('"drug":', '"drugErrors":'), raw.replace('"hours":', '"samples":1,"hours":'),
    raw.replace('"rows":', '"low":1,"rows":'), raw.replace('["API 0",369,602],', ''),
    raw.replace('["API 0",369,602]', '["API 1",369,602]'),
  ]) {
    assert.notEqual(invalid, raw);
    assert.throws(() => decemberRows(invalid));
  }
});

test('Omi readers do not swap editions or request an unreviewed data file', async t => {
  const pages = ['<title>Medical Speech-to-Text Benchmark, December 2026</title>',
    '<div id="board" data-mode="batch" data-set="all" data-metric="wer"></div>',
    '<script src="/js/bench-data.js?v=2026-12-16c"></script>'].join('');
  let html = pages;
  const urls: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    urls.push(url);
    return new Response(url === december.feed ? code(dataset()) : html);
  });
  assert.equal((await december.fetch()).length, 21);
  assert.deepEqual(urls, [december.url, december.feed]);
  await assert.rejects(october.fetch(), /October/);
  for (html of [archive(), pages.replace('16c', '10a'), pages.replace('16c', '16d'), pages.replace('"wer"', '"dose"'), pages + pages]) {
    const n = urls.length;
    await assert.rejects(december.fetch(), /edition/);
    assert.equal(urls.length, n + 1);
  }
});
