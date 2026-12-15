// The source reports no overall score. The headline is the plain mean of the 7 parts, computed by this importer.
// OpenToM tests narrative theory of mind reasoning about character beliefs and attitudes.
// Table 2 reports Macro-averaged F1 across seven question types for vanilla prompting and a fine-tuned baseline.
// Table 3 reports Chain-of-Thought and SimToM prompting on the same seven question types.
// Footnote 5 specifies that GPT-3.5-Turbo and GPT-4-Turbo use their 1106 checkpoints.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.acl-long.466.pdf';

const PART_SPECS = [
  { key: 'locc_f', label: 'Locc (F)', name: 'Location coarse (first-order)' },
  { key: 'locc_s', label: 'Locc (S)', name: 'Location coarse (second-order)' },
  { key: 'locf_f', label: 'Locf (F)', name: 'Location fine (first-order)' },
  { key: 'locf_s', label: 'Locf (S)', name: 'Location fine (second-order)' },
  { key: 'mhop_f', label: 'MHop (F)', name: 'Multi-hop (first-order)' },
  { key: 'mhop_s', label: 'MHop (S)', name: 'Multi-hop (second-order)' },
  { key: 'att', label: 'Att', name: 'Attitude' },
] as const;

const T2_MODELS: { model: string; setting: string; trials?: number }[] = [
  { model: 'Llama2-Chat 7B', setting: 'Vanilla', trials: 5 },
  { model: 'Llama2-Chat 13B', setting: 'Vanilla', trials: 5 },
  { model: 'Llama2-Chat 70B', setting: 'Vanilla', trials: 5 },
  { model: 'Mixtral-Instruct 8x7B', setting: 'Vanilla', trials: 5 },
  { model: 'GPT-3.5-Turbo-1106', setting: 'Vanilla', trials: 5 },
  { model: 'GPT-4-Turbo-1106', setting: 'Vanilla', trials: 5 },
  { model: 'Llama2-Chat 13B', setting: 'Fine-tuned' },
];

const T3_MODELS = ['Mixtral-Instruct 8x7B', 'GPT-3.5-Turbo-1106', 'GPT-4-Turbo-1106'];

const board: Leaderboard = {
  benchmark: 'opentom',
  static: 'paper',
  url: 'https://aclanthology.org/2024.acl-long.466/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2024.acl-long.466/.',
  headline: 'The paper reports no overall score, so this is the plain mean of its 7 question-type Macro F1 scores.',
  aliases: {
    'Llama2-Chat 7B': 'llama-2-chat-7b',
    'Llama2-Chat 70B': 'llama-2-chat-70b',
    'Mixtral-Instruct 8x7B': 'mixtral-8x7b-instruct-v0-1',
    'GPT-3.5-Turbo-1106': 'gpt-3-5-turbo-nov-2023',
    'GPT-4-Turbo-1106': 'gpt-4-turbo-nov-2023',
  },
  parts: Object.fromEntries(PART_SPECS.map((p) => [p.key, { name: p.name, unit: 'score', better: 'higher' }])),
  async fetch() {
    const pdf = await pdfText(feed);
    const t2 = pdf.split('Table 2: Evaluation results')[0]?.split('\f').at(-1);
    const t3 = pdf.split('Table 3: Macro F1 score')[0]?.split('\f').at(-1);
    if (!t2?.includes('Llama2-Chat') || !t3?.includes('SimToM')) {
      throw new Error('Missing Table 2 or Table 3 in OpenToM paper');
    }

    const t2Rows: LeaderboardRow[] = T2_MODELS.map((m) => ({
      model: m.model,
      setting: m.setting,
      ...(m.trials ? { trials: m.trials } : {}),
      score: NaN,
      metrics: {},
    }));
    const t2Lines = t2.split('\n');
    for (const part of PART_SPECS) {
      const re = new RegExp(`^\\s*${part.label.replace(/[()]/g, '\\$&').replace(/\s+/g, '\\s*')}\\s+(.+)$`);
      const line = t2Lines.find((l) => re.test(l));
      if (!line) throw new Error(`Missing Table 2 row for ${part.label}`);
      const nums = [...line.matchAll(/\d+\.\d+(?:±\d+\.\d+)?/g)].map((m) => Number(m[0].split('±')[0]));
      // First 3 columns are Human, Random, Majority. Next 7 are the models.
      if (nums.length !== 10) throw new Error(`Expected 10 numbers in Table 2 row ${part.label}, got ${nums.length}`);
      nums.slice(3).forEach((v, i) => { t2Rows[i].metrics![part.key] = v; });
    }
    for (const r of t2Rows) {
      const vals = PART_SPECS.map((p) => r.metrics![p.key]);
      r.score = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(4));
    }

    const t3Rows: LeaderboardRow[] = [];
    const t3Lines = t3.split('\n');
    const partOrder: Record<string, number[]> = { 'Chain-of-Thought': [], SimToM: [] };
    const matchedLines: { setting: 'Chain-of-Thought' | 'SimToM'; key: string; vals: number[] }[] = [];
    let currentSetting: 'Chain-of-Thought' | 'SimToM' = 'Chain-of-Thought';
    let seenCount = 0;
    for (const line of t3Lines) {
      for (const part of PART_SPECS) {
        const labelRe = part.label.replace(/\(/g, '\\(\\s*').replace(/\)/g, '\\s*\\)').replace(/\s+/g, '\\s*');
        const re = new RegExp(`(?:^|\\s)${labelRe}\\s+(\\d+\\.\\d+)\\*?\\s+[+-]\\s*\\d+\\.\\d+\\s+(\\d+\\.\\d+)\\*?\\s+[+-]\\s*\\d+\\.\\d+\\s+(\\d+\\.\\d+)\\*?\\s+[+-]\\s*\\d+\\.\\d+`);
        const m = line.match(re);
        if (!m) continue;
        if (seenCount >= 7) currentSetting = 'SimToM';
        const vals = [Number(m[1]), Number(m[2]), Number(m[3])];
        matchedLines.push({ setting: currentSetting, key: part.key, vals });
        seenCount++;
        break;
      }
    }
    if (matchedLines.length !== 14) throw new Error(`Expected 14 part rows in Table 3, got ${matchedLines.length}`);
    for (const setting of ['Chain-of-Thought', 'SimToM'] as const) {
      const subset = matchedLines.filter((x) => x.setting === setting);
      if (subset.length !== 7) throw new Error(`Expected 7 rows for ${setting} in Table 3`);
      T3_MODELS.forEach((model, idx) => {
        const metrics: Record<string, number> = {};
        for (const item of subset) metrics[item.key] = item.vals[idx];
        const vals = PART_SPECS.map((p) => metrics[p.key]);
        const score = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(4));
        t3Rows.push({ model, setting, trials: 5, score, metrics });
      });
    }
    void partOrder;
    return checked([...t2Rows, ...t3Rows], 13);
  },
};

export default board;
