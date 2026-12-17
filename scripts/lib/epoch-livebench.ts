import { entries } from './boards/livebench-v1-entries.ts';

// Epoch's public live_bench_external.csv on 2026-12-17. These are copies, not
// fresh runs. Pin the source identifiers, release dates, headline and notes.
// The id distinguishes the two Phi-3 contexts even though both versions say
// 4K. Conversely, neither of the assumptions in Notes is a reported setting.
// [UUID, id, Model version, Release date, Global average, Notes]
const reviewed: [string, string, string, string, number, string][] = [
  ['recdqASZ0IuC0YxYB', 'gemini-2.5-pro-exp-03-25', 'gemini-2.5-pro-exp-03-25', '2025-03-25', 82.35, ''],
  ['rectCQvqMspIuMUQL', 'claude-3-7-sonnet-thinking', 'claude-3-7-sonnet-20250219', '2025-02-24', 76.1, 'Assumed baseline 3.7 Sonnet'],
  ['recMpw98si8R0RbEZ', 'o3-mini-2025-01-31-high', 'o3-mini-2025-01-31_high', '2025-01-31', 75.88, ''],
  ['rec9whDdTVTSY7LHB', 'o1-2024-12-17-high', 'o1-2024-12-17_high', '2024-12-17', 75.67, ''],
  ['recExmZmqW7YXYwL6', 'qwq-32b', 'QwQ-32B', '2025-03-05', 71.96, ''],
  ['recmEkG6ZjErNSgmY', 'deepseek-r1', 'DeepSeek-R1', '2025-01-20', 71.57, ''],
  ['recBLQVNF1SQxcRs5', 'o3-mini-2025-01-31-medium', 'o3-mini-2025-01-31_medium', '2025-01-31', 70.01, ''],
  ['rech09NDATGEoh1cL', 'gpt-4.5-preview', 'gpt-4.5-preview-2025-02-27', '2025-02-27', 68.95, ''],
  ['recEi3b1zYk3uBZrB', 'gemini-2.0-flash-thinking-exp-01-21', 'gemini-2.0-flash-thinking-exp-01-21', '2025-01-21', 66.92, ''],
  ['recBZZKQIAKSN6I99', 'deepseek-v3-0324', 'DeepSeek-V3-0324', '2025-03-24', 66.86, ''],
  ['recxcw5ioUB6pfIkO', 'claude-3-7-sonnet', 'claude-3-7-sonnet-20250219', '2025-02-24', 65.56, ''],
  ['recp77zArkmrVtAc9', 'gemini-2.0-pro-exp-02-05', 'gemini-2.0-pro-exp-02-05', '2025-02-05', 65.13, ''],
  ['recNjdrXdHmTxVD7z', 'chatgpt-4o-latest-2025-03-27', '', '', 64.75, ''],
  ['reciNW7NGONZYYyqW', 'gemini-exp-1206', 'gemini-exp-1206', '2024-12-06', 64.09, ''],
  ['recvvWdzo501b64uE', 'o3-mini-2025-01-31-low', 'o3-mini-2025-01-31_low', '2025-01-31', 62.45, ''],
  ['recasitWHE7H7Vs03', 'qwen2.5-max', 'qwen2.5-max', '2025-01-28', 62.29, ''],
  ['recmd7WAYx5WKcXJc', 'gemini-2.0-flash', 'gemini-2.0-flash-001', '2025-02-05', 61.47, ''],
  ['recV3yTfoMkHtmVjz', 'deepseek-v3', 'DeepSeek-V3', '2024-12-26', 60.45, ''],
  ['recLdd5guVctKb9yL', 'perplexity-sonar-pro', '', '', 60.27, ''],
  ['recj7fNK0MEVgyLKi', 'gemini-2.0-flash-exp', 'gemini-2.0-flash-exp', '2024-12-11', 59.26, ''],
  ['recRpRTARUlOkqHGx', 'claude-3-5-sonnet-20241022', 'claude-3-5-sonnet-20241022', '2024-10-22', 59.03, ''],
  ['rec0Z9z8LcBKQlfYW', 'chatgpt-4o-latest-2025-01-29', '', '', 57.79, ''],
  ['recNY7q0j0gMiXfAZ', 'o1-mini-2024-09-12', 'o1-mini-2024-09-12_medium', '2024-09-12', 57.76, 'Assuming medium thinking effort for o1-mini'],
  ['rec2JcLl70YMWagnc', 'step-2-16k-202411', '', '', 56.02, ''],
  ['rec0Y0yQZvFys9Gzn', 'gpt-4o-2024-08-06', 'gpt-4o-2024-08-06', '2024-08-06', 55.33, ''],
  ['recXwTy2wvo9S2Fqj', 'deepseek-r1-distill-llama-70b', 'DeepSeek-R1-Distill-Llama-70B', '2025-01-20', 54.5, ''],
  ['recdh08mYNm0XRtEJ', 'grok-2-1212', 'grok-2-1212', '2024-12-12', 54.3, ''],
  ['recDz4iZRf1kdhaNL', 'gemini-2.0-flash-lite', 'gemini-2.0-flash-lite', '2025-02-05', 54.29, ''],
  ['reck2GYwVi1tNKEh8', 'gemini-2.0-flash-lite-preview-02-05', 'gemini-2.0-flash-lite-preview-02-05', '2025-02-05', 53.24, ''],
  ['recpa1uv0evEUsc5G', 'dracarys2-72b-instruct', 'Dracarys2-72B-Instruct', '2024-09-30', 52.64, ''],
  ['recdw8UQdbTITlYTI', 'meta-llama-3.1-405b-instruct-turbo', '', '', 52.36, ''],
  ['recLfr29GlO8OsfBK', 'gpt-4o-2024-11-20', 'gpt-4o-2024-11-20', '2024-11-20', 52.19, ''],
  ['recYqCfDddNkq3hsh', 'learnlm-1.5-pro-experimental', 'learnlm-1.5-pro-experimental', '', 52.19, ''],
  ['recdAEf0WvrZgf7V8', 'qwen2.5-72b-instruct-turbo', '', '', 51.44, ''],
  ['recqRhjWWfSXwVHbY', 'llama-3.3-70b-instruct-turbo', 'Llama-3.3-70B-Instruct', '2024-12-06', 50.16, ''],
  ['recOyXHP5UWsgi4xw', 'gemma-3-27b-it', 'gemma-3-27b-it', '2025-03-12', 49.99, ''],
  ['recIYtAnRrJZ0fcOh', 'grok-beta', '', '', 49.18, ''],
  ['recllZLsRVWcJ9ofq', 'claude-3-opus-20240229', 'claude-3-opus-20240229', '2024-02-29', 49.16, ''],
  ['recrBUHMIocn0t6te', 'mistral-large-2411', 'mistral-large-2411', '2024-11-18', 48.43, ''],
  ['receeu3ATJSDcWmNq', 'perplexity-sonar', 'sonar', '', 46.88, ''],
  ['rectqXyfxH36FCQY4', 'qwen2.5-coder-32b-instruct', 'Qwen2.5-Coder-32B-Instruct', '2024-11-21', 46.23, ''],
  ['recWbqOzlGUfw7sF1', 'dracarys2-llama-3.1-70b-instruct', 'Dracarys2-Llama-3.1-70B-Instruct', '2024-08-14', 46.21, ''],
  ['recZ8TejiwJDLWp3q', 'deepseek-r1-distill-qwen-32b', 'DeepSeek-R1-Distill-Qwen-32B', '2025-01-20', 45.55, ''],
  ['recC8umrbBi4o42pU', 'meta-llama-3.1-70b-instruct-turbo', '', '', 44.89, ''],
  ['rec0FIz9Y1qik1sUX', 'mistral-small-2503', 'mistral-small-2503', '2025-03-17', 43.96, ''],
  ['rec4RGhHd7yYOk34I', 'amazon.nova-pro-v1:0', 'amazon.nova-pro-v1:0', '2024-12-03', 43.53, ''],
  ['recH42lHxclBsUK9V', 'claude-3-5-haiku-20241022', 'claude-3-5-haiku-20241022', '2024-10-22', 43.45, ''],
  ['recJ7dBfKG4QF07YO', 'mistral-small-2501', 'mistral-small-2501', '2025-01-25', 42.55, ''],
  ['rec5pXgbGvb9GwNik', 'phi-4', 'phi-4', '2024-12-12', 41.61, ''],
  ['recSSkx4zKe9R7Ky2', 'gpt-4o-mini-2024-07-18', 'gpt-4o-mini-2024-07-18', '2024-07-18', 41.26, ''],
  ['recQqsRBrZo7cX7lk', 'qwq-32b-preview', 'QwQ-32B-Preview', '2024-11-28', 40.25, ''],
  ['rec65t7mJTi9ef4zU', 'gemma-2-27b-it', 'gemma-2-27b-it', '2024-06-24', 38.18, ''],
  ['recZ9vtVonvV3qGLO', 'amazon.nova-lite-v1:0', 'amazon.nova-lite-v1:0', '2024-12-03', 36.35, ''],
  ['recJgbOmrotKr2ZE5', 'qwen2.5-7b-instruct-turbo', '', '', 34.9, ''],
  ['recp6SMmvnWO1UAo7', 'command-r-plus-08-2024', 'c4ai-command-r-plus-08-2024', '2024-08-30', 31.76, ''],
  ['recYbm1OGUQKd0CUI', 'amazon.nova-micro-v1:0', 'amazon.nova-micro-v1:0', '2024-12-03', 29.59, ''],
  ['recRKqBdPRE2hP9Jy', 'gemma-2-9b-it', 'gemma-2-9b-it', '2024-06-24', 28.66, ''],
  ['recnV7aAlTJP1GSI5', 'command-r-08-2024', 'c4ai-command-r-08-2024', '2024-08-30', 27.48, ''],
  ['rec8CAWgNFAMvfMht', 'meta-llama-3.1-8b-instruct-turbo', '', '', 25.97, ''],
  ['rec2x8JSO9CA4xkBy', 'phi-3-small-8k-instruct', 'Phi-3-small-8k-instruct', '2024-04-23', 24.03, ''],
  ['recyNgAVuOsvYtdKw', 'phi-3-mini-128k-instruct', 'Phi-3-mini-4k-instruct', '2024-04-23', 22.36, ''],
  ['rec27C9qpmHPs1Lwq', 'olmo-2-1124-13b-instruct', 'OLMo-2-1124-13B-Instruct', '2024-12-31', 22.12, ''],
  ['recuSbAo75IkmGM80', 'phi-3-mini-4k-instruct', 'Phi-3-mini-4k-instruct', '2024-04-23', 22.08, ''],
  ['reccitYZXEdy5f7ZU', 'gpt-5.1_high', 'gpt-5.1-2025-11-13_high', '2025-11-13', 78.79, ''],
];

const fields = [
  ['Reasoning average', 'Reasoning'], ['Coding average', 'Coding'], ['Mathematics average', 'Mathematics'],
  ['Data analysis average', 'Data Analysis'], ['Language average', 'Language'], ['IF Average', 'IF'],
] as const;
type Source = Record<string, string>;
type Native = [string, string, string | null, string | null, number, string | null, unknown, unknown, Record<string, number>];
export interface LiveBenchShard { rows: Native[]; others: Native[] }

// The one undated record matches only 2025-05-30 across all 11 releases.
// Epoch gives six rounded categories and the overall. The May leaderboard
// includes a seventh (Agentic Coding). Do not average Epoch's six numbers.
export function liveBenchCopy(row: Source, shard: LiveBenchShard) {
  const hit = reviewed.find(([uuid]) => uuid === row.UUID);
  if (!hit) return;
  const [, id, version, release, score, notes] = hit;
  const may = id === 'gpt-5.1_high';
  if (row.id !== id || row['Model version'] !== version || row['Release date'] !== release ||
      row['LiveBench Version'] !== (may ? '' : 'LiveBench-2024-11-25') ||
      row.Source !== 'LiveBench Leaderboard' || row['Source link'] !== 'https://livebench.ai/#/' ||
      row.Notes !== notes || row.Harness || row.Agent || row.Scaffold || row['Reasoning effort'] ||
      row['Reasoning level'] || row.Reasoning || !/^\d+(?:\.\d+)?$/.test(row['Global average']) ||
      Number(row['Global average']) !== score) return;
  const benchmark = may ? 'livebench-1-0-2025-05-30' : 'livebench-1-0-2024-11-25';
  const slug = may ? 'gpt-5.1-2025-11-13-high' : id;
  const entry = entries[slug];
  if (!entry) return;
  const candidates = (runs: Native[]) => runs.filter(r => r[0] === benchmark && r[2] === entry.setting);
  const linked = candidates(shard.rows);
  const other = candidates(shard.others);
  if (linked.length + other.length !== 1) return;
  const native = linked[0] ?? other[0];
  if (native[3] !== null || native[4] !== score || !native[8] ||
      (linked.length ? native[1] !== entry.alias : native[1] !== (entry.name ?? slug))) return;
  const metrics: Record<string, number> = {};
  for (const [field, category] of fields) {
    if (!/^\d+(?:\.\d{1,2})?$/.test(row[field])) return;
    const actual = native[8][category], printed = Number(row[field]);
    // Native category means retain more precision than Epoch's two places.
    if (!Number.isFinite(actual) || Math.abs(actual - printed) > 0.005000000001) return;
    metrics[category] = printed;
  }
  return { benchmark, model: native[1], matched: linked.length === 1, setting: entry.setting,
    score, date: release || null, metrics };
}

export function liveBenchCopies(file: string, column: string, records: Source[], shard: LiveBenchShard) {
  if (file !== 'live_bench_external.csv' || column !== 'Global average') throw new Error('Unexpected Epoch LiveBench export');
  const seen = new Set<string>();
  const results = records.map(r => {
    const copy = liveBenchCopy(r, shard);
    if (!copy || seen.has(r.UUID)) throw new Error('Review changed Epoch LiveBench row ' + r.id);
    seen.add(r.UUID);
    return copy;
  });
  if (seen.size !== reviewed.length) throw new Error('Incomplete Epoch LiveBench export');
  return results;
}
