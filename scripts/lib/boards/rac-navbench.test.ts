import assert from 'node:assert/strict';
import test from 'node:test';
import { racNavTables } from './rac-navbench.ts';
import memroi, { memroiRows } from '../../leaderboards/memroi.ts';

function comparison() {
  const models = ['GPT-6.2 Astra', 'GPT-6.2 Sol', 'Claude Fable 5.2', 'Claude Opus 5.5'];
  const results: Record<string, unknown>[] = [];
  const rates = { sr: 75, safe: 50, ped: 1.2, dcr: 91 };
  for (const task of ['pg', 'vln']) {
    for (const level of ['static', 'moderate', 'high']) {
      const group = { mode: 'paired', task, level, ...rates, rac: 40 };
      const count = task === 'pg' ? 19 : 18;
      for (let i = 0; i < count; i++) {
        results.push({ ...group, name: models[i] ? models[i] + ' + FLUX' : 'Policy ' + i,
          group: models[i] ? 'Frontier LLM' : 'Policy' });
      }
      results.push({ ...group, name: 'Oracle + FLUX', group: 'Reference' });
      if (task === 'vln' && level === 'moderate') {
        results.push({ ...group, name: 'Human teleoperation', group: 'Reference' });
      }
    }
    const full = { mode: 'full', task, level: 'moderate', ...rates, rac: 39, rc: 61, spl: 32, latency: 1 };
    for (let i = 0; i < (task === 'pg' ? 15 : 14); i++) {
      results.push({ ...full, name: 'Full ' + i, group: 'Policy' });
    }
    results.push({ ...full, name: 'Oracle + FLUX', group: 'Reference' });
    for (const name of models) {
      results.push({ mode: 'real', task, level: 'moderate', name, group: 'Frontier LLM',
        ...rates, rac: 32, wait: 7, paused: { ...rates, rac: 41 } });
    }
  }
  for (const group of ['Standalone', 'Oracle 10 m']) {
    for (let i = 0; i < 8; i++) {
      results.push({ mode: 'guard', task: 'pg', level: 'moderate', name: 'Control ' + i, group, ...rates });
    }
  }
  const interfaces = models.flatMap(model => ['Discrete', '+ FLUX'].map(setting => ({
    group: 'Frontier LLMs (Agentic Harness)', model, setting,
    pg_SR_pct: '75', pg_SafeSR_pct: '50', pg_DCR_pct: '91', pg_tokens_k: '55', pg_time_min: '0.4', pg_cost_usd: '1.26',
    vln_SR_pct: '75', vln_SafeSR_pct: '50', vln_DCR_pct: '91', vln_tokens_k: '65', vln_time_min: '2', vln_cost_usd: '2.35',
  })));
  const parse = () => racNavTables(JSON.stringify(results), JSON.stringify(interfaces), '2026-12-18')['rac-navbench'];
  return { results, interfaces, parse };
}

test('RAC-NavBench keeps task, crowd and runtime conditions separate', () => {
  const tables = comparison().parse();
  assert.equal(tables.length, 13);
  assert.equal(tables.flatMap(t => t.rows).length, 172);
  assert.ok(tables.every(t => t.rows.every(r => !r.label.includes('Oracle') && !r.label.includes('Human'))));
  const real = tables.find(t => t.key === 'real-vln-moderate')!;
  assert.deepEqual(real.rows[0].values, [32, 75, 50, 91, 1.2, 7, 41, 75, 50, 91, 1.2]);
  const guard = tables.find(t => t.key === 'guard-pg-moderate')!;
  assert.equal(guard.columns.length, 4);
  assert.equal(tables.find(t => t.key === 'interfaces-vln')!.rows[0].values.at(-1), 2.35);
});

test('RAC-NavBench rejects missing policies, corrupt values and mismatched interface results', () => {
  for (const edit of [(r: ReturnType<typeof comparison>) => r.results.shift(),
    (r: ReturnType<typeof comparison>) => r.results.push(r.results[0]),
    (r: ReturnType<typeof comparison>) => r.results[0].safe = 90,
    (r: ReturnType<typeof comparison>) => r.results[0].rac = 51,
    (r: ReturnType<typeof comparison>) => r.results[0].dcr = null,
    (r: ReturnType<typeof comparison>) => r.interfaces[1].pg_DCR_pct = '87',
    (r: ReturnType<typeof comparison>) => r.interfaces[1].vln_cost_usd = 'free',
    (r: ReturnType<typeof comparison>) => r.interfaces.pop()]) {
    const r = comparison();
    edit(r);
    assert.throws(r.parse, /RAC-NavBench/);
  }
});

test('MemROI keeps systems and separate cost definitions and stops on a changed snapshot', () => {
  assert.equal(memroi.harnesses, 'system');
  assert.equal(memroi.costPer, 'run');
  assert.notDeepEqual(memroi.stats.simulated_total_usd_mean, memroi.stats.cost_agent_usd_mean);
  assert.throws(() => memroiRows('{"arms":[]}', '{}', '{}'), /Review changed MemROI/);
});
