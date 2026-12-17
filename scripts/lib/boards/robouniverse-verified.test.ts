import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readRoboUniverse } from '../../leaderboards/robouniverse-verified.ts';

const names = ['GPT-6.2 Astra', 'Claude Opus 5.5', 'GPT-6 Astra', 'GPT-6.1 Sol', 'GPT-6 Luna', 'Qwen4-Max',
  'Doubao-Seed-Evolving-1105', 'DeepSeek-V4.1-Flash-1017', 'Tencent-Hy4', 'Kimi-K3.1-Pro', 'GLM-5.3-Flash'];
const families = ['Pick &amp; Place', 'Assembly &amp; Articulation', 'Deformable &amp; Material', 'Composite',
  'Co-Transport &amp; Handover', 'Co-Assembly &amp; Stabilization', 'Co-Deformable &amp; Transfer', 'Staged Coordination'];
const table = (rows: string[][]) => '<table>' + rows.map(r =>
  '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</table>';

function fixture(models = names) {
  const runs = models.map((model, i) =>
    [model, i === 0 ? 'Codex' : 'Claude Code', 'max', ...Array<string>(8).fill(i === 0 ? '100' : '0'), i === 0 ? '100' : '0']);
  const all = table([['Model', 'Harness', 'Effort', 'Single-arm', 'Dual-arm', 'Overall'],
    families.map(s => s + ' ↗'), ['Closed-source'], ...runs.slice(0, 7), ['Open-source'], ...runs.slice(7)]);
  function arm(offset: number) {
    return table([['Model', 'Harness', 'Effort', offset === 0 ? 'Single-arm' : 'Dual-arm'],
      families.slice(offset, offset + 4), ['Closed-source'], ...runs.slice(0, 7).map(slice),
      ['Open-source'], ...runs.slice(7).map(slice)]);
    function slice(r: string[]) { return [...r.slice(0, 3), ...r.slice(offset + 3, offset + 7)]; }
  }
  return 'RoboUniverse-Verified. Final 500 held-out tasks.' +
    all + arm(0) + arm(4) +
    table([['Model', 'Overall Final 500 · success rate (%)', 'Training',
      'Single-arm Franka · success rate (%)', 'Dual-arm AgileX · success rate (%)'],
      ['Qwen3.6-35B-A3B', '0.8', 'Base model', '2.0', '0.0'],
      ['RoboUniverse-35B-A3B Ours', '21.2', 'Language-backbone SFT', '40.5', '8.3']]);
}

test('RoboUniverse counts each Final 500 run once and keeps the published training splits', () => {
  const rows = readRoboUniverse(fixture());
  assert.equal(rows.length, 13);
  assert.equal(rows[0].score, 100);
  assert.equal(rows[1].score, 0);
  assert.equal(rows[1].metrics?.material, 0);
  assert.equal(rows[0].metrics?.franka, undefined);
  assert.equal(rows[0].harness, 'Codex');
  assert.equal(rows[11].metrics?.agile, 0);
  assert.equal(rows[12].harness, 'Claude Code');
  assert.equal(rows[12].metrics?.placement, 62.2);
  assert.equal(readRoboUniverse(fixture([...names, 'A new model'])).length, 14);
});

test('RoboUniverse rejects split drift, partial comparison tables and changed training scores', () => {
  const html = fixture();
  for (const bad of [
    html.replace('Final 500', 'Final 250'), html.replace('Composite', 'Placement'),
    html.replace('Codex', ''), html.replace('100', '99%'), html.replace('100', '0'),
    html.replaceAll('>100<', '>99<'), html.replace('>100</td></tr>', '>80</td></tr>'),
    html.replace('21.2', '22.2'), html.replace('40.5', ''), html + html,
    fixture(names.slice(1)), fixture([...names, names[1]]),
  ]) assert.throws(() => readRoboUniverse(bad), /RoboUniverse-Verified/);
});
