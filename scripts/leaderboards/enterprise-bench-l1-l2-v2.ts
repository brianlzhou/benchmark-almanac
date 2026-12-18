// DevRev publishes the complete L1-L2 v2 (renamed 2.0) results as one YAML record per run.
// Keep the submission dates and row links already recorded from Harbor before its page stopped embedding rows.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText, githubHeaders } from '../lib/util.ts';

const url = 'https://github.com/devrev/enterprise-bench/tree/main/leaderboard/entries';
const feed = 'https://api.github.com/repos/devrev/enterprise-bench/contents/leaderboard/entries';
const raw = 'https://raw.githubusercontent.com/devrev/enterprise-bench/main/leaderboard';
const harbor = 'https://hub.harborframework.com/datasets/Enterprise-Bench/l1-l2-bench-v2/latest/leaderboards/main/rows';
const revision = 'caaa5e633c8c2d9dfd346a339fe7f62a949754b8';
interface Run { file: string; digest: string; submitted?: string; id?: string; partialMetering?: boolean }
interface File { name: string; type: string; path: string; download_url: string; sha: string; size: number }

// Review cohort, harness, judge and metering changes before accepting new or replaced records.
const runs: Run[] = [
  { file: '2026-12-01__deepseek-harness__deepseek-v4-1-flash.yaml', partialMetering: true,
    digest: '8ab35daca772d5199e1cb0a9ea085639ac7033f8ad3b6c6ffba73d83af67d8d1' },
  { file: '2026-11-13__computer__gpt-6-1-sol.yaml',
    digest: '29acd186bab069f665db79a599d54d9e0256427c3bf79e54df600d0bfeb5a3d6', submitted: '2026-11-25', id: '75cf8241-3f70-4e2a-b9d4-123612e7fb7d' },
  { file: '2026-11-12__computer__claude-opus-5-5.yaml',
    digest: '74f12af328a11bf16c0857cdf8fc9dc30da3dd5c9c201cea89b692f45988e0cd', submitted: '2026-11-25', id: '49ca8308-70d6-4c8b-b84b-d29ec1e46e1a' },
  { file: '2026-11-12__claude-code__glm-5-3.yaml',
    digest: 'fc8d5ca63d08dc4c1c3ff7586b4fe14af5a68ba0afa9c2da1f71fd19a78a4dd8', submitted: '2026-11-24', id: '490353d7-58eb-4271-b06a-996af1efca82' },
  { file: '2026-11-11__claude-code__claude-opus-5-5.yaml',
    digest: 'd5736c664e9cb715a5663d920af7f548fdb87d30f900ad7b92e021142e0f1b01', submitted: '2026-11-12', id: 'aaa74a4f-d63c-4f67-957f-0672448080c2' },
  { file: '2026-11-10__codex__gpt-6-1-sol.yaml',
    digest: '14c01a9ddbddc69a7f901e1ad2ebacf98a87be496bfe19d9058ed4284b0362f8', submitted: '2026-11-12', id: '0bfdf602-6776-49ec-a422-d2d47cff1256' },
];

async function checked(path: string, digest: string) {
  const text = await fetchText(raw + '/' + path, { redirect: 'error' }, 1);
  if (createHash('sha256').update(text).digest('hex') !== digest) throw new Error('Enterprise-Bench source changed: ' + path);
  return text;
}

async function readRun(run: Run, file: File): Promise<LeaderboardRow> {
  const text = await checked('entries/' + run.file, run.digest);
  // Check that the raw host and the public directory agree on the same Git blob.
  const size = Buffer.byteLength(text);
  if (size !== file.size || createHash('sha1').update('blob ' + size + '\0' + text).digest('hex') !== file.sha)
    throw new Error('Enterprise-Bench directory and raw file disagree');
  // The reviewed YAML files have plain scalars and one row each. Keep only aggregate fields.
  const body = text.split('  trial_ids:\n')[0];
  const fields = new Map([...body.matchAll(/^    ([a-z0-9_]+): (.+)$/gm)].map(([, key, value]) => [key, value]));
  const scalar = (key: string) => {
    const value = fields.get(key);
    if (!value) throw new Error('Missing Enterprise-Bench field: ' + key);
    return value;
  };
  const number = (key: string) => {
    const value = Number(scalar(key));
    if (!Number.isFinite(value)) throw new Error('Invalid Enterprise-Bench field: ' + key);
    return value;
  };
  const trials = number('n_trials');
  if (fields.size !== 18 || trials !== 210 || !/^  status: display$/m.test(body)) throw new Error('Incomplete Enterprise-Bench 2.0 row');
  const output = number('output_tokens');
  const cached = number('cached_input_tokens'), uncached = number('uncached_input_tokens');
  if (cached + uncached + output !== number('total_tokens')) throw new Error('Inconsistent Enterprise-Bench token counts');
  return {
    model: scalar('model_display_name'), harness: scalar('agent_display_name'), agentOrg: scalar('agent_org_display_name'),
    score: number('accuracy'), trials, cost: number('total_cost_usd'),
    preserveCostPrecision: true,
    // The entry template uses the run date in each filename. Older dates record Harbor submissions.
    date: run.submitted ?? run.file.slice(0, 10),
    link: run.id ? harbor + '/' + run.id : 'https://github.com/devrev/enterprise-bench/blob/' + revision + '/leaderboard/entries/' + run.file,
    // DeepSeek's relay measured only 209 of the 210 trials.
    tokens: run.partialMetering ? undefined : output / trials,
    metrics: {
      passAt2: number('pass_at_2'), passAt3: number('pass_at_3'), passAt4: number('pass_at_4'), passAt5: number('pass_at_5'),
      runTotalTokens: number('total_tokens'), runOutputTokens: output, runCachedInputTokens: cached,
      runUncachedInputTokens: uncached, latency: number('avg_trial_duration_sec'),
    },
  };
}

const board: Leaderboard = {
  benchmark: 'enterprise-bench-l1-l2-v2', url, feed,
  terms: 'DevRev publishes the aggregate leaderboard entries in its Apache-2.0 repository on GitHub.',
  aliases: { 'DeepSeek V4.1-Flash (LiteLLM -> Baseten)': 'deepseek-v4-1-flash' },
  harnesses: 'system',
  costPer: 'run',
  exactMetrics: ['runTotalTokens', 'runOutputTokens', 'runCachedInputTokens', 'runUncachedInputTokens'],
  stats: {
    passAt2: { name: 'pass@2', unit: 'score', better: 'higher', note: 'Pass rate from 0 to 1.' },
    passAt3: { name: 'pass@3', unit: 'score', better: 'higher', note: 'Pass rate from 0 to 1.' },
    passAt4: { name: 'pass@4', unit: 'score', better: 'higher', note: 'Pass rate from 0 to 1.' },
    passAt5: { name: 'pass@5', unit: 'score', better: 'higher', note: 'Pass rate from 0 to 1.' },
    runTotalTokens: { name: 'Total run tokens', unit: 'tokens' },
    runOutputTokens: { name: 'Total run output tokens', unit: 'tokens' },
    runCachedInputTokens: { name: 'Cached input tokens', unit: 'tokens' },
    runUncachedInputTokens: { name: 'Uncached input tokens', unit: 'tokens' },
    latency: { name: 'Average trial duration', unit: 'seconds', better: 'lower' },
  },
  async fetch() {
    await checked('leaderboard.yaml', '99f7ad3a118dbc4e3d94df98368cc24f969a4cd3758ec2bca6498da52760adfe');
    const files = await fetchJson<File[]>(feed, { headers: githubHeaders(), redirect: 'error' });
    const entries = new Set(runs.map(run => run.file));
    if (!Array.isArray(files)) throw new Error('Enterprise-Bench directory unavailable');
    const listing = new Map<string, File>();
    for (const file of files) {
      if (file.name === '.gitkeep' && file.type === 'file' && file.size === 0) continue;
      listing.set(file.name, file);
      if (file.type !== 'file' || !entries.delete(file.name) || file.path !== 'leaderboard/entries/' + file.name ||
          file.download_url !== raw + '/entries/' + file.name) throw new Error('Enterprise-Bench entry list changed');
    }
    if (entries.size) throw new Error('Missing Enterprise-Bench entries');
    const rows: LeaderboardRow[] = [];
    for (const run of runs) rows.push(await readRun(run, listing.get(run.file)!));
    return rows;
  },
};
export default board;
