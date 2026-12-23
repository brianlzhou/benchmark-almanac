import assert from 'node:assert/strict';
import test from 'node:test';
import { readEmberBoard } from '../../leaderboards/ember-bench.ts';

const retrieved = '2026-12-23';
const labels = [
  'Human (mean of 2)', 'Gemini 4 Argon', 'GPT-6 Astra (xhigh)', 'Gemini 3.8 Flash', 'Claude Opus 5.5',
  'Gemini 3.1 Pro Preview', 'Doubao-Seed-2.1-Pro', 'Qwen3.8 Max', 'GPT-6 Sol', 'Qwen3.8 Omni Flash',
  'Qwen3.5 397B-A17B', 'Qwen3.5 35B-A3B', 'Qwen3.5 122B-A10B', 'Qwen3.8 27B', 'Qwen3.8 Flash',
  'MiMo V2.6 Pro', 'Qwen3-VL 32B', 'MiMo V2.6 Flash', 'Qwen3-VL 8B', 'Qwen3-VL 235B-A22B',
];

// Synthetic ties test competition ranks without copying a particular leaderboard snapshot.
function fixture() {
  const columns = ['overall', 'p_all', 'p_l1', 'p_l2', 'p_l3', 'p_l4', 'c_all', 'c_l2', 'c_l3', 'c_l4'];
  const rows: Parameters<typeof readEmberBoard>[1]['rows'] = [];
  const html = labels.map((name, i) => {
    const joint = i === 1 || i === 4;
    const category = i === 0 ? 'human' : i < 10 ? 'closed' : 'open';
    const row: (typeof rows)[number] = { name, category };
    if (joint || i === 2) row.source = 'follow_up';
    const rank = !i ? '—' : i < 3 ? '1' : i;
    const value = !i ? 100 : i < 3 ? 80 : 80 - i;
    const cells = columns.map(k => {
      const blank = joint && /^[pc]_l[234]$/.test(k);
      row[k] = blank ? null : value;
      return '<td data-key="' + k + '">' + (blank ? '—' : value.toFixed(1)) + '</td>';
    });
    const combined = joint ? 'P + C by level' + [2, 3, 4].map(level => {
      row['combined_l' + level] = value;
      return '<span>L' + level + ' · ' + value.toFixed(1) + '%</span>';
    }).join('') : '';
    rows.push(row);
    return '<tr><th>' + rank + '</th><th>' + name + '<span>' + (row.source ? 'Follow-up' : '') + '</span>' + combined + '</th>' + cells.join('') + '</tr>';
  }).join('');
  return {
    html: 'Video-history setting (V) · Accuracy (%) P covers 548 questions and C covers 151. ' +
      'Overall pools correctness across all 699 questions. Unanswered items count as incorrect. ' +
      'L1 / TASK PROGRESS L2 / SELF-INDUCED ANOMALY L3 / EXTERNAL INTERVENTION L4 / COMPOUND LONG-HORIZON ' +
      '205 P · 0 C 113 P · 58 C 128 P · 60 C 102 P · 33 C ' +
      'Overall ranks cover 19 models. Ties share rank. The human reference is unranked.' +
      '<table><tr><th>Model</th></tr><tr><th>Overall</th></tr>' + html + '</table>',
    feed: { setting: 'V', metric: 'Accuracy (%)', paper: 'https://arxiv.org/abs/2610.05013', rows, columns },
  };
}

test('EMBER-Bench separates joint levels, settings and the unranked human', () => {
  const { html, feed } = fixture();
  const { rows: scores, tables } = readEmberBoard(html, feed, retrieved);
  const reference = tables['ember-bench'][0];
  assert.equal(reference.retrieved, retrieved);
  assert.equal(reference.columns[6].name, 'Traceback');
  assert.deepEqual(reference.rows, [{ label: 'Human (mean of 2)', values: Array(10).fill(100) }]);
  assert.equal(scores.length, 19);
  assert.equal(scores[0].model, 'Gemini 4 Argon');
  assert.equal(scores[0].score, 80);
  assert.equal(scores[0].metrics?.combined_l2, 80);
  assert.equal(scores[0].metrics?.p_l2, undefined);
  assert.equal(scores[1].metrics?.p_l2, 80);
  assert.equal(scores[1].metrics?.combined_l2, undefined);
  assert.match(scores[1].setting!, /xhigh/);
  assert.match(scores[4].setting!, /Preview/);
});

test('EMBER-Bench rejects scope, roster, precision and display drift', () => {
  const { html, feed } = fixture();
  for (const s of ['548 questions', '699 questions', '58 C', 'Video-history', 'EXTERNAL INTERVENTION', '80.0%', '>80.0<', '>3</th>', 'data-key="p_l2"']) {
    assert.throws(() => readEmberBoard(html.replace(s, '?'), feed, retrieved), /EMBER-Bench/, s);
  }
  const changes: ((f: typeof feed) => void)[] = [
    f => { f.setting = 'frame'; }, f => { f.rows.pop(); }, f => { f.columns.reverse(); },
    f => { f.rows[0].category = 'open'; }, f => { f.rows[2] = f.rows[3]; },
    f => { f.rows[4].p_l2 = 0; }, f => { f.rows[3].overall = 77.001; },
    f => { f.rows[7].trials = 9; }, f => { delete f.rows[1].combined_l4; },
  ];
  for (const change of changes) {
    const copy = structuredClone(feed);
    change(copy);
    assert.throws(() => readEmberBoard(html, copy, retrieved), /EMBER-Bench/);
  }
});

test('EMBER-Bench checks totals when the same level changes in both sources', () => {
  const { html, feed } = fixture();
  feed.rows[1].combined_l2 = 90;
  assert.throws(() => readEmberBoard(html.replace('L2 · 80.0%', 'L2 · 90.0%'), feed, retrieved), /joint levels/);
  feed.rows[1].combined_l2 = 80;
  feed.rows[2].p_l2 = 90;
  const changed = html.replace('data-key="p_l2">80.0', 'data-key="p_l2">90.0');
  assert.throws(() => readEmberBoard(changed, feed, retrieved), /directional levels/);
});
