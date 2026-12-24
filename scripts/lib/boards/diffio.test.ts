import { strict as assert } from 'node:assert';
import test from 'node:test';
import board from '../../leaderboards/diffio-speech-enhancement.ts';
import { checkRecordings, checkRelease, diffioRows, recordingGroups } from './diffio.ts';

const settings = [
  ['Original', 'Original'],
  ['Diffio 4.7 Pro', 'Diffio 4.7 Pro'],
  ['Diffio 4.7 Flash', 'Diffio 4.7 Flash'],
  ['Adobe Podcast Enhance Speech v2', 'Adobe Podcast'],
  ['Auphonic (Speech Isolation)', 'Auphonic'],
  ['Cleanvoice', 'Cleanvoice'],
  ['Descript Studio Sound', 'Descript Studio Sound'],
  ['ElevenLabs Voice Isolator', 'ElevenLabs'],
];
const groups = Object.entries(recordingGroups);

function clips() {
  const header = 'clip_id,recording,group,duration_seconds,source,run_date,scoreq,scoreq_gain,word_error_percent,estimated_speaker_similarity';
  const records = [header];
  let i = 0;
  for (const [id, [, count]] of groups) {
    for (let j = 0; j < count; j++, i++) {
      for (const [k, [source]] of settings.entries()) {
        const title = i === 58 ? 'Fish and Wildlife Service interview in wind' : 'Recording ' + i;
        const score = k === 0 ? 2 : i === 58 && k <= 2 ? 4.697 : k === 2 ? (i < 36 ? 4 : 2) : 3;
        records.push([i, title, id, i === 0 ? 29.95 : i === 1 ? 30 : 29, source, k === 0 ? '' : k < 3 ? '2026-11-03' : '2026-10-22',
          score, score === 4.697 ? 2.697 : score - 2, 110.5, 0.8].join(','));
      }
    }
  }
  return records.join('\n');
}

test('Diffio checks the 472 clip results and permits word error rates over 100%', () => {
  const csv = clips();
  checkRecordings(csv);
  const lines = csv.split('\n');
  assert.throws(() => checkRecordings(lines.slice(0, -1).join('\n')), /missing clip setting/);
  assert.throws(() => checkRecordings(csv + '\n' + lines[1]), /duplicate/);
  for (const [a, b] of [
    ['29.95', '0'], ['29.95', '29.75'], ['archived-sermon', 'echo-room'], ['110.5', '-1'],
    ['2026-11-03', '2026-10-22'], [',3,1,110.5', ',3,2,110.5'], ['Original,,2,0', 'Original,,2,1'],
  ]) {
    assert.notEqual(csv.replace(a, b), csv);
    assert.throws(() => checkRecordings(csv.replace(a, b)), /Diffio/);
  }
  assert.throws(() => checkRelease(csv, '', ''), /release/);
});

const table = (rows: string[][]) => '<table>' + rows.map(row => '<tr>' + row.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</table>';
function study() {
  const scores = [['Recording', 'WER ↓', 'SCOREQ ↑ Gain', 'Gain ↑', 'Voice match ↑']];
  const intervals = [['Recording', 'Word error rate', 'SCOREQ gain', 'Voice match']];
  const tools = [['Tool', 'Settings']], pairs = [['Tool', 'Word error rate', 'SCOREQ']];
  const prices = [['Tool and plan', 'Gain', 'WER', 'Rate']];
  const header = 'source,recordings,scoreq,scoreq_gain,scoreq_gain_low95,scoreq_gain_high95,word_error_percent,word_error_percent_low95,word_error_percent_high95,estimated_speaker_similarity,estimated_speaker_similarity_low95,estimated_speaker_similarity_high95';
  const summary = [header], parts = ['group,' + header];
  for (const [k, [source, label]] of settings.entries()) {
    const values = [k ? 4.343 : 2, k ? 2.343 : 0, k ? 2.1 : 0, k ? 2.5 : 0, 4.1, 3.1, 5.3, 0.805, 0.79, 0.85];
    summary.push([source, 59, ...values].join(','));
    for (const [id, [, count]] of groups) parts.push([id, source, count, ...values].join(','));
    scores.push([label, '4.1%', k ? '4.34 +2.34' : '2.00', k ? '+2.34' : '–', '0.81']);
    intervals.push([k ? label : 'Original recording', 'Word error rate 3.1% to 5.3%', k ? 'SCOREQ gain 2.10 to 2.50' : 'SCOREQ gain –', 'Voice match 0.79 to 0.85']);
    if (!k) continue;
    tools.push([source, 'Settings test']);
    prices.push([k + ' ' + label + ' Basic', '+2.34', '4.1%', '$1.60/h']);
    if (k > 1) pairs.push([label, 'Word error rate Better on 12, worse on 7, tied on 40',
      k === 2 ? 'SCOREQ Better on 36, worse on 22, tied on 1' : 'SCOREQ Better on 37, worse on 22, tied on 0']);
  }
  const html = '<p>Updated November 3, 2026. 5 hours of audio per month. Wins, losses and ties against Diffio 4.7 Pro</p>' +
    '<p>On the Fish and Wildlife Service interview in wind, Flash and Pro tie at 4.697. Before rounding, Flash led by less than 0.001.</p>' +
    [scores, intervals, tools, pairs, prices].map(table).join('');
  return { html, overall: summary.join('\n'), breakdown: parts.join('\n') };
}

test('Diffio ranks seven configurations, keeps the archive precision and separates plan prices from run cost', () => {
  const { html, overall, breakdown } = study();
  const rows = diffioRows(html, overall, breakdown, checkRecordings(clips()));
  assert.equal(rows.length, 7);
  assert.ok(rows.every(r => r.model !== 'Original' && r.cost === undefined && r.metrics?.hourlyRate === 1.6));
  const flash = rows.find(r => r.model === 'Diffio 4.7 Flash')!;
  assert.deepEqual([flash.score, flash.low, flash.high, flash.metrics?.qualityWins, flash.metrics?.qualityTies], [2.343, 2.1, 2.5, 37, 0]);
  assert.equal(rows[0].date, '2026-11-03');
  assert.equal(rows.at(-1)?.date, '2026-10-22');
});

test('Diffio refuses a changed study, incomplete comparisons and inconsistent units', () => {
  const { html, overall, breakdown } = study();
  const checked = checkRecordings(clips());
  for (const [a, b] of [
    ['Flash led', 'Pro led'], ['4.697', '4.696'], ['36, worse on 22', '35, worse on 23'],
    ['November 3', 'December 3'], ['5 hours', '6 hours'], ['4.1%', '0.041'], ['$1.60/h', '$1.60/min'],
    ['$1.60/h', '$0/h'], ['Better on 37', 'Better on 36'], ['SCOREQ gain –', 'SCOREQ gain 0'],
    ['Word error rate 3.1%', 'Word error rate 3.4%'], ['Diffio 4.7 Flash', 'Flash'],
  ]) {
    assert.notEqual(html.replace(a, b), html);
    assert.throws(() => diffioRows(html.replace(a, b), overall, breakdown, checked), /Diffio/);
  }
  const otherTie = checkRecordings(clips().replaceAll('interview in wind', 'interview elsewhere'));
  assert.throws(() => diffioRows(html, overall, breakdown, otherTie), /rounded Flash comparison/);
  assert.throws(() => diffioRows(html, overall.replace('Original,59', 'Original,58'), breakdown, checked), /summary/);
  assert.throws(() => diffioRows(html, overall.replace('2.343,2.1', '2.343,2.4'), breakdown, checked), /interval/);
  assert.throws(() => diffioRows(html, overall, breakdown.replace('archived-sermon', 'music-bed'), checked), /subgroup/);
});

test('Diffio reads all three release CSVs at one archive revision and rejects substitute bytes', async (t) => {
  const archive = 'https://huggingface.co/datasets/nathan-diffio/speech-enhancement-scores-59/raw/a88ef49c36b520ed6601682ae4409e5c9f2f96a7/';
  const requests: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    requests.push(url);
    return new Response('replaced');
  });
  await assert.rejects(board.fetch(), /scores changed since the November 3 release/);
  assert.equal(board.feed, archive + 'summary_overall.csv');
  assert.deepEqual(requests.sort(), [
    'https://diffio.ai/speech-enhancer-benchmark/', archive + 'scores.csv',
    archive + 'summary_overall.csv', archive + 'summary_by_group.csv',
  ].sort());
});
