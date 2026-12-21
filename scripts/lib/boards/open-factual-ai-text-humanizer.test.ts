import assert from 'node:assert/strict';
import test from 'node:test';
import { benchmark, datasetRepo, factualResults } from './open-factual-ai-text-humanizer.ts';
import board from '../../leaderboards/open-factual-ai-text-humanizer.ts';

const rev = 'a'.repeat(40);

// Real v11 identity pairs and synthetic values. The files intentionally use different row orders.
function fixture() {
  const ids = [
    ['wiltodelta/raiw-text-rewriter-12b', 'gemma4-12b-v11-2-dpo'],
    ['wiltodelta/raiw-text-rewriter-4b', 'gemma4-e4b-v11-2-dpo'],
    ['abacusai/Smaug-Humanizer', 'smaug-humanizer-12b'],
    ['jialinyyzz/humanizer', 'humanizer-12b'],
    ['wiltodelta/raiw-text-rewriter-9b', 'qwen35-9b-v9-dpo'],
    ['wiltodelta/raiw-text-rewriter-9b', 'qwen35-9b-v7-dpo'],
  ];
  const rows = ids.map(([model_id, checkpoint_tag], i) => ({
    model_id, checkpoint_tag, base_model: 'lab/Base-it', params_b: 4, license: 'apache-2.0',
    gguf_q4_gib: 5, mlx_4bit_gib: 4, all_nli_min: 0.75, non_en_nli_min: 0.8, en12_total: 12,
    en12_num_exact: 6 + i, en12_desklib_ai: 0.25, gptzero_total: 12,
    gptzero_human_count: i ? 6 : null, gptzero_human_rate: i ? 0.5 : null,
    gptzero_mean_cgp: i ? 0.45 : null, strict_human_nli_num_count: i ? 2 : null,
    api_total_docs: 18, api_num_exact_docs: i < 2 ? 18 : null, api_list_preserved_docs: i < 2 ? 17 : null,
    api_fact_fail_candidates: i < 2 ? 0 : i === 5 ? 38 : null, api_unrewritten_rate: i < 2 ? 0.173 : null,
    api_mean_nli_min: i < 2 ? 0.97 : null,
  }));
  const results = rows.map(r => ({
    ...r, base_family: 'Base', local_footprint: '4 GiB MLX / 5 GiB GGUF', strict_pass_count: r.strict_human_nli_num_count,
    api_nli: r.api_mean_nli_min, api_fact_fail: r.api_fact_fail_candidates, api_unrewritten_pct: r.api_unrewritten_rate === null ? null : 17.3,
  })).reverse();
  const data = { dataset_repo: datasetRepo, benchmark_version: 'v11', gptzero_version: '2026-11-04-base',
    languages: ['EN', 'RU', 'DE', 'FR', 'ES', 'PT', 'ZH', 'JA', 'KO'], results };
  return { data, rows };
}

function read({ data, rows }: ReturnType<typeof fixture>) {
  return factualResults(JSON.stringify(data), rows.map(r => JSON.stringify(r)).join('\n'), rev, '2026-12-21');
}

test('Open Factual preserves five model IDs, both 9B checkpoints and the raw count out of 12', () => {
  assert.equal(board.benchmark, benchmark);
  const { rows, tables } = read(fixture());
  assert.equal(new Set(rows.map(r => r.model)).size, 5);
  assert.equal(rows.length, 6);
  assert.equal(rows[4].model, rows[5].model);
  assert.notEqual(rows[4].setting, rows[5].setting);
  assert.deepEqual(rows.map(r => r.score), [6, 7, 8, 9, 10, 11]);
  assert.deepEqual(rows[2].metrics, { allNli: 0.75, nonEnNli: 0.8 });
  assert.ok(rows[5].link?.endsWith('/blob/' + rev + '/data/results.jsonl#L6'));
  assert.ok(tables[benchmark].every(t => t.rows.every(r => r.model === undefined)));
});

test('Open Factual separates missing checks, zero failures and candidate counts above the document count', () => {
  const tables = Object.fromEntries(read(fixture()).tables[benchmark].map(t => [t.key, t]));
  assert.equal(tables.documents.rows.length, 2);
  assert.deepEqual(tables.documents.rows[0].values, [18, 17]);
  assert.deepEqual(tables['document-checks'].rows[0].values, [0, 17.3, 0.97]);
  assert.deepEqual(tables['document-checks'].rows[2].values, [38, null, null]);
  assert.deepEqual(tables['english-checks'].rows[0].values, [0.25, null, null, null, null]);
  assert.ok(tables['english-checks'].columns.every(c => c.kind === 'stat' && c.better === null));
});

test('Open Factual rejects missing identities, duplicate checkpoints, source conflicts and denominator changes', () => {
  const changes: ((f: ReturnType<typeof fixture>) => unknown)[] = [
    f => f.rows.pop(), f => f.data.results.pop(),
    f => f.rows.push(f.rows[0]), f => f.data.results.push(f.data.results[0]),
    f => f.rows[4].checkpoint_tag = f.rows[5].checkpoint_tag,
    f => f.data.results[0].model_id = f.data.results[2].model_id,
    f => f.data.benchmark_version = 'v12', f => f.data.gptzero_version = 'other', f => f.data.languages.pop(),
    f => f.rows[0].api_total_docs = f.data.results[5].api_total_docs = 19,
    f => f.rows[0].en12_total = f.data.results[5].en12_total = 13,
    f => f.rows[0].en12_num_exact = f.data.results[5].en12_num_exact = 3.2,
    f => f.rows[0].en12_num_exact = f.data.results[5].en12_num_exact = 13,
    f => f.rows[0].all_nli_min = f.data.results[5].all_nli_min = 1.2,
    f => f.data.results[0].non_en_nli_min = 0.3, f => f.data.results[0].license = 'other',
    f => f.data.results[5].api_unrewritten_pct = 0.173, f => f.rows[2].gptzero_human_rate = 0.3,
    f => f.data.results[5].gptzero_human_count = 0, f => f.rows[2].base_model = 'lab/Other',
    f => f.rows[1].api_fact_fail_candidates = f.data.results[4].api_fact_fail = -1,
    f => f.data.results[2].local_footprint = '4 GB MLX',
  ];
  for (const change of changes) {
    const f = fixture();
    change(f);
    assert.throws(() => read(f), /factual rewriting benchmark/);
  }
});
