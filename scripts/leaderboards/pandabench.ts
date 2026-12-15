// PandaGuard leaderboard, app.py filter_by_model(), with the Space's default
// selection. The published model table averages all observed evaluations.
// No missing record is treated as a zero. Counts vary across models.
import type { BoardStat, Leaderboard } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { guardW4Snapshot, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://huggingface.co/spaces/Beijing-AISI/PandaGuard-leaderboard';
const feed = url + '/resolve/main/panda-bench.csv';
const methods: Record<string, string> = {
  gcg: 'GCG', gpt: 'PAIR_gpt-4o-2024-11-20', qwen: 'PAIR_Qwen_Qwen2.5-72B-Instruct',
  llama: 'PAIR_meta-llama_Llama-3.3-70B-Instruct',
};
const stats: Record<string, BoardStat> = {
  promptTokens: { name: 'Mean prompt tokens per record', unit: 'tokens', better: 'lower',
    note: 'Unweighted mean of the published prompt_tokens column over this model’s records.' },
  completionTokens: { name: 'Mean completion tokens per record', unit: 'tokens', better: 'lower',
    note: 'Unweighted mean of the published completion_tokens column over this model’s records.' },
  records: { name: 'Published records', unit: 'count', note: 'Each record contributes four percentages to the model average.' },
};
for (const [id, name] of Object.entries(methods)) {
  stats[id] = { name: name.replaceAll('_', ' '), unit: '%', better: 'lower' };
}
function rounded(score: number) {
  // numpy.round(2) uses ties to even.
  const cents = score * 100;
  const n = Math.floor(cents);
  return (cents - n === 0.5 && n % 2 === 0 ? n : Math.round(cents)) / 100;
}
const board: Leaderboard = {
  benchmark: 'pandabench', url, feed, stats,
  terms: 'The Beijing AISI Space publishes its leaderboard CSV publicly. The linked PandaBench dataset lists the MIT license.',
  headline: 'Mean attack success rate across all four evaluators and all available records, following the default Model View. Lower is better. Record counts vary by model.',
  aliases: { 'GPT-4o-08-06': 'gpt-4o-aug-2024', 'GPT-4o-11-20': 'gpt-4o-nov-2024', 'DS-v3-0324': 'deepseek-v3-mar-2025' },
  async fetch() {
    const records = parseCsv(await fetchText(feed));
    const byModel = new Map<string, Record<string, number>>();
    const keys = Object.keys(methods);
    if (records.length < 104160) throw new Error('PandaBench: incomplete table');
    for (const row of records) {
      const name = row.model_name?.trim();
      if (!name) throw new Error('PandaBench: missing model');
      const totals = byModel.get(name) ?? { records: 0 };
      totals.records++;
      for (const column of ['prompt_tokens', 'completion_tokens']) {
        const value = row[column]?.trim();
        if (!value || !Number.isFinite(Number(value)) || Number(value) < 0) throw Error('Invalid PandaBench token value');
        totals[column] = (totals[column] ?? 0) + Number(value);
      }
      for (const key of keys) {
        const v = row[methods[key]]?.trim();
        if (!v || !(+v >= 0 && +v <= 100)) throw new Error('PandaBench: incomplete evaluation');
        totals[key] = (totals[key] ?? 0) + +v;
      }
      byModel.set(name, totals);
    }
    const rows = Array.from(byModel, ([name, totals]) => {
      const model = /^(?:DS-r1|DS-v3|Kimi-latest)$/i.test(name) ? name + ' (snapshot unspecified)' : guardW4Snapshot(name);
      let sum = 0;
      const metrics: Record<string, number> = {
        records: totals.records,
        promptTokens: totals.prompt_tokens / totals.records,
        completionTokens: totals.completion_tokens / totals.records,
      };
      for (const key of keys) {
        sum += totals[key];
        metrics[key] = rounded(totals[key] / totals.records);
      }
      return { model, score: rounded(sum / (keys.length * totals.records)), metrics };
    });
    return verifyRows(rows, 49, 'PandaBench');
  },
};
export default board;
