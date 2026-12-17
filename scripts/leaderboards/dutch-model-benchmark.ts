// The authors' Vue leaderboard renders src/table.json. It extends EMNLP 2023 Table 2.
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const FEED = 'https://raw.githubusercontent.com/wietsedv/dumbench/main/src/table.json';
const tasks = [
  ['lassy-pos', 'pos', 'Part of speech tagging (Lassy)', 'Accuracy'],
  ['sonar-ne', 'ner', 'Named entity recognition (SoNaR)', 'F1'],
  ['wicnl', 'wsd', 'Word sense disambiguation (WiC-NL)', 'Accuracy'],
  ['dpr', 'pr', 'Pronoun resolution (DPR)', 'Accuracy'],
  ['copanl', 'cr', 'Causal reasoning (COPA-NL)', 'Accuracy'],
  ['sicknl-nli', 'nli', 'Natural language inference (SICK-NL)', 'Accuracy'],
  ['dbrd', 'sa', 'Sentiment analysis (DBRD)', 'Accuracy'],
  ['dalc', 'ald', 'Abusive language detection (DALC)', 'F1'],
  ['squadnl', 'qa', 'Question answering (SQuAD-NL)', 'F1'],
] as const;

// Keep the original Table 2 identities. Two different rows (English DeBERTa and
// multilingual mDeBERTa) link to the same model_id, so that link cannot identify a row.
const paperNames = new Map([
  ['BERTje base', 'BERTje'], ['RobBERT v1 base', 'RobBERTV1'], ['RobBERT v2 base', 'RobBERTV2'],
  ['RobBERT 2022 base', 'RobBERT2022'], ['mBERT cased base', 'mBERTcased'],
  ['XLM-R base', 'XLM-Rbase'], ['mDeBERTa v3 base', 'mDeBERTaV3base'], ['XLM-R large', 'XLM-Rlarge'],
  ['BERT base', 'BERTbase'], ['RoBERTa base', 'RoBERTabase'], ['DeBERTa v3 base', 'DeBERTaV3base'],
  ['BERT large', 'BERTlarge'], ['RoBERTa large', 'RoBERTalarge'], ['DeBERTa v3 large', 'DeBERTaV3large'],
]);
interface Result {
  name: string;
  lang: string;
  size: string;
  rer: number;
  tasks: Record<string, { score: number; rer: number }>;
}

// Match the precision displayed by Leaderboard.vue, including negative error reductions.
const percent = (fraction: number) => Number((fraction * 100).toFixed(1));

export function dutchRows(input: unknown): LeaderboardRow[] {
  if (!Array.isArray(input) || input.length < 18) throw new Error('DUMB leaderboard incomplete');
  const entries = new Map<string, Result>();
  for (const item of input as Result[]) {
    const name = item?.name?.replace(/<sub>([^<>]+)<\/sub>$/, ' $1').replaceAll('&nbsp;', ' ').trim();
    if (!name || /[<>&]/.test(name) || !item.size || !name.endsWith(' ' + item.size) ||
        (name === 'mDeBERTa v3 base' && item.lang !== 'multilingual') ||
        (name === 'DeBERTa v3 base' && item.lang !== 'english')) throw new Error('DUMB model identity changed');
    const model = paperNames.get(name) ?? name;
    if (entries.has(model)) throw new Error('DUMB duplicate model ' + model);
    if (!Number.isFinite(item.rer) || !item.tasks || Object.keys(item.tasks).length !== tasks.length)
      throw new Error('DUMB score or task count changed for ' + model);
    entries.set(model, item);
  }
  for (const model of [...paperNames.values(), 'Tik-to-Tok base', 'Tik-to-Tok large', 'RobBERT 2023 base', 'RobBERT 2023 large'])
    if (!entries.has(model)) throw new Error('DUMB missing model ' + model);

  const baseline = entries.get('BERTje')!;
  const rows: LeaderboardRow[] = [];
  for (const [model, entry] of entries) {
    const metrics: Record<string, number> = {};
    let sum = 0;
    for (const [task, key] of tasks) {
      const value = entry.tasks[task];
      const base = baseline.tasks[task]?.score;
      if (!Number.isFinite(value?.score) || value.score < 0 || value.score > 1 || !Number.isFinite(value.rer) ||
          !Number.isFinite(base) || base >= 1 || Math.abs(value.rer - (value.score - base) / (1 - base)) > 1e-6)
        throw new Error('DUMB invalid score or error reduction for ' + model + ' on ' + task);
      metrics[key] = percent(value.score);
      metrics[key + 'Rer'] = percent(value.rer);
      sum += value.rer;
    }
    // Validate the scoring rule, then store only the authors' reported headline.
    if (Math.abs(entry.rer - sum / tasks.length) > 1e-6) throw new Error('DUMB headline changed for ' + model);
    rows.push({ model, score: percent(entry.rer), metrics });
  }
  return rows;
}

const parts: Record<string, BoardPart> = {};
for (const [, key, name, metric] of tasks) {
  parts[key] = { name: name + ' · ' + metric, group: 'Task scores', unit: '%', better: 'higher' };
  parts[key + 'Rer'] = { name: name + ' · RER', group: 'Relative error reduction', unit: '%', better: 'higher' };
}

const board: Leaderboard = {
  benchmark: 'dutch-model-benchmark',
  url: 'https://wietsedv.github.io/dumbench/',
  feed: FEED,
  terms: 'Public results published by Wietse de Vries and colleagues in the DUMB leaderboard repository. https://github.com/wietsedv/dumbench',
  headline: 'The authors report the average relative error reduction (RER) against BERTje over nine Dutch language tasks.',
  parts,
  async fetch() {
    return dutchRows(await fetchJson(FEED));
  },
};
export default board;
