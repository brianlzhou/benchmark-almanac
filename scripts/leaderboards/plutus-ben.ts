// TheFinAI's page reads TheFinAI/greek-contents live. The local data.json
// snapshot is only its offline fallback. Use the same columns as the page.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardW4Snapshot, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const feed = 'https://datasets-server.huggingface.co/rows?dataset=TheFinAI/greek-contents&config=default&split=train&offset=0&length=100';
const parts = {
  FinNum: 'Numeric NER', FinText: 'Textual NER', QA: 'Question answering',
  FNS: 'Summarization', MultiFin: 'Topic classification',
};
// Preserve row flags exactly. A provider flag is neither a certification of
// the run nor a substitute for its provider's name.
const flags = {
  officialProviderFlag: 'Official Providers', mixtureOfExperts: 'MoE',
  mergedModel: 'Merged', chatTemplateFlag: 'Chat Template',
};
const stats: Record<string, BoardStat> = {
  ...Object.fromEntries(Object.entries(flags).map(([k, name]) => [k, {
    name, unit: 'count', note: 'The dataset reports a Boolean flag. One means true and zero means false.',
  }])),
  paramsB: { name: 'Parameters', unit: 'billions', better: 'lower' },
  co2Kg: { name: 'Reported CO₂ cost (kg)', better: 'lower', note: 'The source dataset gives kilograms without specifying the scope of the measurement.' },
};
for (const [id, name] of Object.entries(parts)) {
  stats[id + 'Raw'] = { name: name + ' (raw)', unit: 'score', better: 'higher' };
}
type Page = {
  num_rows_total: number;
  partial: boolean;
  rows: { row_idx: number; truncated_cells: string[]; row: Record<string, unknown> }[];
};
const board: Leaderboard = {
  benchmark: 'plutus-ben', url: 'https://huggingface.co/spaces/TheFinAI/Open-Greek-Financial-LLM-Leaderboard',
  feed, parts, stats,
  terms: 'The Apache-2.0 Space reads TheFinAI’s public Greek leaderboard dataset, which has no separate score license.',
  headline: 'The unweighted mean of the five normalized task scores. The Space shows parameter counts only for open models.',
  chart: {
    title: 'Does a bigger model mean better Greek finance?',
    x: { key: 'paramsB', label: 'Parameters', unit: 'B', better: 'lower', log: true },
    y: { key: 'score', label: 'Average score', better: 'higher' },
    note: 'The chart covers open models only. The API providers do not publish model sizes.',
  },
  async fetch() {
    const rows: LeaderboardRow[] = [];
    let total: number | undefined;
    do {
      const page: Page = await fetchJson<Page>(feed.replace('offset=0', 'offset=' + rows.length));
      total ??= page.num_rows_total;
      if (page.partial || !Number.isSafeInteger(total) || total !== page.num_rows_total || !page.rows.length ||
          rows.length + page.rows.length > total) throw new Error('Plutus: incomplete dataset');
      for (const {row: r, row_idx, truncated_cells} of page.rows) {
        const name = r.fullname;
        const open = r['Available on the hub'];
        const license = r['Hub License'];
        const date = r['Submission Date'];
        if (row_idx !== rows.length || truncated_cells.length || typeof name !== 'string' ||
            typeof open !== 'boolean' || typeof date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(date) ||
            (license != null && typeof license !== 'string') || r.Flagged !== false) throw new Error('Plutus: check result metadata');
        const model = name === 'deepseek-chat' ? 'DeepSeek-V3 (deepseek-chat, snapshot unspecified)' : guardW4Snapshot(name);
        const read = (key: string, max: number) => {
          const n = r[key];
          if (typeof n !== 'number' || !(n >= 0 && n <= max)) throw new Error('Plutus: invalid ' + key);
          return n;
        };
        const score = read('Average ⬆️', 100);
        const metrics: Record<string, number> = {};
        for (const [key, field] of Object.entries(flags)) {
          if (typeof r[field] !== 'boolean') throw new Error('Plutus: missing Boolean ' + field);
          metrics[key] = Number(r[field]);
        }
        let sum = 0;
        for (const key of Object.keys(parts)) {
          sum += metrics[key] = read(key, 100);
          metrics[key + 'Raw'] = read(key + ' Raw', 1);
        }
        if (Math.abs(score - sum / 5) > 1e-6) throw new Error('Plutus: task mean changed');
        if (r['CO₂ cost (kg)'] != null) metrics.co2Kg = read('CO₂ cost (kg)', Number.MAX_VALUE);
        if (open) metrics.paramsB = read('#Params (B)', Number.MAX_VALUE);
        if (open && !metrics.paramsB) throw new Error('Plutus: unknown size');
        rows.push({ model, score, date, open, license: license || undefined, params: metrics.paramsB, metrics });
      }
    } while (rows.length < total);
    return verifyRows(rows, 25, 'Plutus');
  },
};
export default board;
