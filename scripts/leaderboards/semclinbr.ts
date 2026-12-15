// GRUPOMED4U/clinical_ner_benchmark_paper, ef1aa75dcdcce99008f38f6f4166b044e862162c, predictions/<model>/report.md lines 1–3 and 20–24. Dataset SemClinBr, Overall metrics, Micro F1. Each report supplies both precision and recall and the three macro measures.
import type { Leaderboard, BoardStat, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn } from '../lib/boards/doi-source-table.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const labels: Record<string, string> = {
  anatomy: 'Anatomy', chemicals: 'Chemicals & Drugs', concepts: 'Concepts & Ideas', devices: 'Devices',
  disorders: 'Disorders', beings: 'Living Beings', organizations: 'Organizations', phenomena: 'Phenomena',
  physiology: 'Physiology', procedures: 'Procedures',
};
const stats: Record<string, BoardStat> = {
  precision: { name: 'Micro precision', unit: '%', better: 'higher' },
  recall: { name: 'Micro recall', unit: '%', better: 'higher' },
  macroPrecision: { name: 'Macro precision', unit: '%', better: 'higher' },
  macroRecall: { name: 'Macro recall', unit: '%', better: 'higher' },
  macroF1: { name: 'Macro F1', unit: '%', better: 'higher' },
};
for (const [key, name] of Object.entries(labels)) {
  stats[key + '_precision'] = { name: name + ' precision', unit: '%', better: 'higher' };
  stats[key + '_recall'] = { name: name + ' recall', unit: '%', better: 'higher' };
  stats[key + '_tp'] = { name: name + ' true positives', unit: 'count', better: 'higher' };
  stats[key + '_fp'] = { name: name + ' false positives', unit: 'count', better: 'lower' };
  stats[key + '_fn'] = { name: name + ' false negatives', unit: 'count', better: 'lower' };
}

function percent(cell: string): number {
  if (!/^(?:0(?:[.]\d+)?|1(?:[.]0+)?)$/.test(cell)) throw new Error('Unexpected SemClinBr fraction ' + cell);
  return Number(cell + 'e2');
}

const feed = 'https://raw.githubusercontent.com/GRUPOMED4U/clinical_ner_benchmark_paper/ef1aa75dcdcce99008f38f6f4166b044e862162c/predictions/gemini-2.5-pro/report.md';

export default {
  benchmark: 'semclinbr',
  url: 'https://github.com/GRUPOMED4U/clinical_ner_benchmark_paper/tree/ef1aa75dcdcce99008f38f6f4166b044e862162c/predictions',
  feed,
  host: 'de Almeida and colleagues',
  static: 'paper',
  terms: 'The comparison authors publish the aggregate scores and per-label counts in the public repository accompanying their study.',
  headline: 'The score is the published micro F1 for SemClinBr across ten semantic groups. The authors count overlapping spans with the same label as matches.',
  parts: labels,
  stats,
  async fetch() {
    const systems = [
      'gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gpt-4.1',
      'gpt-5-minimal', 'gpt-5-mini-minimal', 'gpt-5-nano-minimal',
    ];
    const rows: LeaderboardRow[] = [];
    for (const id of systems) {
      const link = feed.replace('/gemini-2.5-pro/', '/' + id + '/');
      const report = await fetchText(link);
      const provider = id.startsWith('gpt') ? 'openai' : 'google_genai';
      const text = report.replaceAll('**', '');
      const [parts, overall] = markdownTables(report);
      if (!text.startsWith('Model: ' + provider + ':' + id + '\n') || !text.includes('\nDataset: SemClinBr\n') ||
          parts?.length !== 11 || parts[0].join() !== 'label,tp,fp,fn,precision,recall,f1' ||
          overall?.length !== 3 || overall[0].join() !== 'Metric type,Precision,Recall,F1' ||
          overall[1][0] !== 'Micro' || overall[2][0] !== 'Macro') throw new Error('Changed SemClinBr report for ' + id);
      const csv = parseCsv(await fetchText(link.replace('report.md', 'metrics.csv')));
      if (csv.length !== 10) throw new Error('Missing SemClinBr group for ' + id);
      const [, precision, recall, f1] = overall[1];
      const [, macroPrecision, macroRecall, macroF1] = overall[2];
      const metrics: Record<string, number> = {
        precision: percent(precision), recall: percent(recall), macroPrecision: percent(macroPrecision),
        macroRecall: percent(macroRecall), macroF1: percent(macroF1),
      };
      // Some CSV files omit labels. Verify the reported row order against all six numeric cells.
      for (const [key, label] of Object.entries(labels)) {
        const index = parts.findIndex(r => r[0] === label);
        const row = csv[index - 1];
        if (!row || (row.label && row.label !== label)) throw new Error('Missing SemClinBr label ' + label);
        for (const [j, field] of ['tp', 'fp', 'fn', 'precision', 'recall', 'f1'].entries()) {
          const value = numberIn(row[field]);
          const printed = numberIn(parts[index][j + 1]);
          if ((j < 3 ? value : Number(value.toPrecision(6))) !== printed) {
            throw new Error('SemClinBr report and CSV disagree for ' + id + ' ' + label + ' ' + field);
          }
          metrics[field === 'f1' ? key : key + '_' + field] = j < 3 ? value : percent(row[field]);
        }
      }
      rows.push({
        model: id.startsWith('gemini-') ? id + ' (snapshot unspecified)' : id.replace(/-minimal$/, ''),
        setting: id.endsWith('-minimal') ? 'Minimal reasoning effort' : undefined,
        score: percent(f1), metrics, link,
      });
    }
    return checked(rows, 7);
  },
} satisfies Leaderboard;
