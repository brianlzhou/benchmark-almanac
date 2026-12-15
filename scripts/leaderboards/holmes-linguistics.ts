// Holmes comprehensive leaderboard, holmes-tools tree 71be46af8b17e8b2ab63b3fd4b19435b85df4ae0.
// Reproduce the authors' default Overall column. Do not average F1 scores or substitute FlashHolmes.
// The paper's selected ranks describe a different comparison pool. They are not score inputs here.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const root = 'https://raw.githubusercontent.com/Holmes-Benchmark/holmes-tools/HEAD/';
const feed = root + 'data/holmes_results_f1.csv';
const parts = {
  discourse: 'Discourse',
  morphology: 'Morphology',
  reasoning: 'Reasoning',
  semantics: 'Semantics',
  syntax: 'Syntax',
};
const competencies = Object.keys(parts);
const glove = 'sentence-transformers/average_word_embeddings_glove.840B.300d';
// Table 9 and the board disagree about these sizes. GloVe's displayed 300 is the dimension.
const omitSize = new Set(['albert-base-v2', 'bert-base-uncased', 'roberta-base', 'gpt2', 'facebook/bart-base', glove]);

// The default model pool affects every score. Require review when the data or either scoring file changes.
// Never run any downloaded code.
async function pinned(url: string, expected: string): Promise<string> {
  const text = await fetchText(url);
  if (createHash('sha256').update(text).digest('hex') !== expected) {
    throw new Error('Holmes: official leaderboard input changed at ' + url);
  }
  return text;
}

function readBoard(csv: string, app: string): LeaderboardRow[] {
  const data = parseCsv(csv);
  const fields = Object.keys(data[0] ?? {});
  // utils.py 17–39 groups by five keys and drops the index and train portion.
  // Each key is unique in this release and the only train portion is 1.
  if (
    data.length !== 208 ||
    fields.length !== 66 ||
    data.some((r) => r['train portion'] !== '1.0') ||
    new Set(data.map((r) => r.probe)).size !== data.length
  )
    throw new Error('Holmes: probe layout changed');
  // leaderboard.py 188 selects processed columns[6:-1]. With five grouping columns this
  // excludes the first and last model columns in the source. Use exactly the published pool.
  const models = fields.slice(8, -1);
  const params = new Map(Array.from(app.matchAll(/^\s*'([^']+)': (\d+),\s*$/gm), (m) => [m[1], Number(m[2])]));
  if (models.length !== 57 || params.size !== 63) throw new Error('Holmes: model list changed');

  // utils.py 42–49: ascending rank per probe, maximum rank on ties, leaving blanks out.
  // Compare against all available peer scores, including available cells of incomplete models.
  const probes = data.map((row) => {
    const scores = models.map((model) => (row[model] === '' ? null : Number(row[model])));
    const present = scores.filter((x): x is number => x !== null);
    if (present.some((x) => !Number.isFinite(x) || x < -1 || x > 1)) throw new Error('Holmes: invalid probe');
    const ranks = scores.map((value) => (value === null ? null : present.filter((x) => x <= value).length));
    return { part: row['linguistic subfield'], ranks };
  });
  // leaderboard.py 190–201 and 213–214. Rescale down the model column separately
  // for every scope. The one-decimal display has no exact half-step ties in this release.
  function percentage(ranks: number[]): number {
    const low = Math.min(...ranks);
    const span = Math.max(...ranks) - low;
    if (span <= 0) throw new Error('Holmes: degenerate rank range');
    const total = ranks.reduce((sum, rank) => sum + (rank - low), 0);
    return (100 * total) / (span * ranks.length);
  }
  const complete = models.flatMap((name, i) => {
    const ranks = probes.map((p) => p.ranks[i]);
    // The app skips missing cells when computing a mean. Only import all-208-probe results.
    if (!ranks.every((rank): rank is number => rank !== null)) return [];
    const overall = percentage(ranks);
    const metrics = Object.fromEntries(
      competencies.map((key) => {
        const subset = ranks.filter((_, j) => probes[j].part === key);
        return [key, Number(percentage(subset).toFixed(1))];
      }),
    );
    const size = params.get(name);
    if (!size) throw new Error('Holmes: missing model metadata');
    const row: LeaderboardRow = {
      model: name === glove ? 'Glove.840B' : name,
      setting: 'Holmes comprehensive, full training portion',
      score: Number(overall.toFixed(1)),
      metrics,
      ...(omitSize.has(name) ? {} : { params: size / 1e9 }),
    };
    return [{ overall, row }];
  });
  const rows = complete.sort((a, b) => b.overall - a.overall).map((r) => r.row);
  return checkedRows(rows, 52, 'Holmes');
}

const board: Leaderboard = {
  benchmark: 'holmes-linguistics',
  url: 'https://holmes-leaderboard.streamlit.app/',
  feed,
  terms: 'The Holmes authors publish the leaderboard data and scoring logic in their public holmes-tools repository.',
  headline:
    'The comprehensive leaderboard ranks 57 models per probe and averages each model’s normalized ranks as a percentage. We show only models with results on all 208 probes.',
  parts,
  aliases: {
    'albert-base-v2': 'albert-base',
    'databricks/dolly-v2-12b': 'dolly-2-0-12b',
    'meta-llama/Llama-2-7b-hf': 'llama-2-7b',
    'meta-llama/Llama-2-13b-hf': 'llama-2-13b',
    'meta-llama/Llama-2-70b-hf': 'llama-2-70b',
    'meta-llama/Llama-2-13b-chat-hf': 'llama-2-chat-13b',
  },
  async fetch() {
    const data = await pinned(feed, 'df7e4bed771617272da927325319f57f9c16935025ee9d02e1810b3e0667fd4a');
    const app = await pinned(
      root + 'leaderboard.py',
      '187a1eada1d5db740fdc892b54308a1a5044615ea6ce288ca8e547e915e24306',
    );
    await pinned(root + 'utils.py', 'b7f50213f4e35f2f7429355b9c3438e0df69533493a5a76c84d15b6c6374a07b');
    return readBoard(data, app);
  },
};

export default board;
