import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readSpeechOverview } from './speech-anti-spoofing.ts';

const heading = 'Rank|System|Size|Mean|Trial|LRLspoof|🏁 Old|Links';
const cells = (s: string, tag: string) => '<tr>' + s.split('|').map(v => '<' + tag + '>' + v + '</' + tag + '>').join('') + '</tr>';
const table = (row: string) => '<table>' + cells(heading, 'th') + cells(row, 'td') + '</table>';
const view = (pooled: boolean) =>
  '<div class="view" data-view="' + (pooled ? 'pooled' : 'aggregated') + '">' +
  '<h2>Gold</h2>' + table((pooled ? '1' : '2') + '|Full ★|250M|5.1|10.2|0.0|2.0|') +
  '<h2>Silver</h2>' + table((pooled ? '2|Partial ✔|1B|7.2' : '1|Partial ✔|1B|3.6') +
    '|3.6|<span title="excluded 8.5">n/a*</span>||') +
  '<h2>Bronze</h2><p>No systems in this tier yet.</p>' +
  '<h2>Unpublished (ranked within this tier)</h2>' + table('1|Private ★||1.1|1.1|||') + '</div>';
const page = '3 systems · 3 datasets · Last refreshed <section id="overview">' +
  '<input value="aggregated" checked> missing datasets = 50% EER, excluded from Mean &amp; coverage' +
  view(false) + view(true) + '</section>';

test('the Arena publishes two rankings and excludes overlaps, frozen datasets and unpublished entries from the main comparison', () => {
  const { rows, parts } = readSpeechOverview(page);
  assert.deepEqual(rows.map(r => r.model), ['Full', 'Partial']);
  assert.deepEqual(Object.keys(parts), ['ds_Trial', 'ds_LRLspoof']);
  assert.equal(rows[0].params, 0.25);
  assert.equal(rows[0].metrics!.ds_LRLspoof, 0);
  assert.equal(rows[1].metrics!.ds_LRLspoof, undefined);
  assert.equal(rows[1].score, 3.6);
  assert.equal(rows[1].metrics!.pooled, 7.2);
  assert.equal(rows[1].metrics!.pooledRank, 2);
  assert.equal(rows[1].metrics!.rank, 1);
});

test('the Arena rejects missing views, inconsistent datasets and shifted results', () => {
  for (const bad of [
    page.replace(view(true), ''), page.replace('3 datasets', '2 datasets'), page.replace('3 systems', '4 systems'),
    page.replace('>10.2<', '>12.0<'), page.replace('>5.1<', '>101<'), page.replace('>Mean<', '>Total<'),
    page.replace('>Full ★<', '>Partial ★<'), page.replace('>LRLspoof<', '>Trial<'),
  ]) assert.throws(() => readSpeechOverview(bad), /Unexpected Speech Anti-Spoofing Arena/);
});
