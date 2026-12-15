// DrugProt-M and DrugProt-L have different background corpora but the same 750 gold test abstracts.
// Table 5 gives each team's best main run. Table 6 gives all 21 large-scale runs. The learned
// Turku-BSC comparison is repeated in both tables. Count it once. Max-recall assigns every label.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { addNlm, addUtHealth, addKu, addBibliome, addDescriptionModels, drugStats, relationParts } from '../lib/boards/pub-drugprot.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fraction, pmcTable } from '../lib/boards/pub-clinical-tables.ts';

const feed = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10683943/';
const delaware = 'https://raw.githubusercontent.com/bionlplab/drugprot_biocreative_vii2021/main/README.md';
const board: Leaderboard = {
  benchmark: 'drugprot', static: 'paper', url: feed + '#T5', feed,
  terms: 'The DrugProt organizers published the article under Creative Commons Attribution. The team reports carry their own journal terms. Tang et al. use CC BY-NC 4.0. Aldahdooh et al. Figures 4 and 5 use CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). CU-UD reports additional runs in its public README.',
  headline: 'Micro F1 covers all relation types on the 750 gold abstracts. The large-scale runs processed more background documents.',
  parts: relationParts,
  stats: {
    ...drugStats,
    teamPrecision: { name: 'Team-reported micro precision', unit: 'score', better: 'higher' },
    teamRecall: { name: 'Team-reported micro recall', unit: 'score', better: 'higher' },
    teamF1: { name: 'Team-reported micro F1', unit: 'score', better: 'higher',
      note: 'CU-UD run 3 and KU-AZ run 2 each differ from the organizer result by 0.0001.' },
    precision: { name: 'Micro precision', unit: 'score', better: 'higher' },
    recall: { name: 'Micro recall', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const body = await fetchText(feed);
    const prose = text(body);
    const rows: LeaderboardRow[] = [];
    // The text supplies two more precise F1 values than the rounded Table 5 cells.
    const humboldt = /Humboldt team obtained the top-scoring results with a micro-average F ?1-score of (0\.\d+)/.exec(prose);
    const nlm = /NLM-NCBI team achieved the highest micro-average F ?1-score of 0\.\d+ in the Large Scale DrugProt track, while they obtained (0\.\d+) in the Main DrugProt track/.exec(prose);
    if (!humboldt || !nlm || !prose.includes('including the 750 test set documents')) throw new Error('DrugProt track description changed');
    const precise: Record<string, number> = { Humboldt: fraction(humboldt[1]), 'NLM-NCBI': fraction(nlm[1]) };
    for (const [table, track, count] of [['T5', 'DrugProt-M', 33], ['T6', 'DrugProt-L', 24]] as const) {
      const [header, ...bodyRows] = pmcTable(body, table, count, 6);
      if (header.join('|') !== 'ID|Team|Run|Precision|Recall|F1-score') throw new Error('Changed DrugProt columns');
      let team = '';
      let id = '';
      for (const [number, name, run, p, r, f] of bodyRows) {
        if (name === 'Max-recall baseline' || (name === 'Turku-BSC system' && table === 'T6')) continue;
        const comparison = name === 'Turku-BSC system';
        if (name) { team = name; id = number; }
        if (!team || (!comparison && !/^\d+$/.test(id)) || !/^[1-5]$/.test(run)) throw new Error('Unknown DrugProt run');
        const rounded = fraction(f);
        const score = table === 'T5' ? (precise[team] ?? rounded) : rounded;
        if (Math.abs(rounded - score) > 0.00005) throw new Error('DrugProt result differs between prose and table');
        rows.push({
          model: comparison ? team : team + ' (DrugProt)', submitter: comparison ? 'Turku-BSC' : team,
          setting: comparison ? 'Organizer baseline' : track + ', team ' + id + ', run ' + run,
          score, metrics: { precision: fraction(p), recall: fraction(r) }, link: feed + '#' + table,
        });
      }
    }
    if (rows.length !== 52) throw new Error('Expected 30 main runs, 21 large-scale runs and one trained baseline');

    // Table 4 and reference 68 identify these five CU-UD submissions. The large
    // track has only one CU-UD submission, distinct from all five main-track runs.
    const readme = await fetchText(delaware);
    const tab = markdownTables(readme).find(t => t[0]?.join() === 'Run,System,Precision,Recall,F1-score');
    const best = rows.find(r => r.submitter === 'CU-UD' && r.setting === 'DrugProt-M, team 3, run 3');
    if (!best || !tab || tab.length !== 6 || !readme.includes('CU-UD: text-mining drug and chemical-protein interactions') ||
        tab[3][1] !== 'Stacking (MLP)+Majority Voting' || !readme.includes('F1 score of ' + tab[3][4])) {
      throw new Error('Changed CU-UD DrugProt submissions');
    }
    const link = 'https://github.com/bionlplab/drugprot_biocreative_vii2021#results';
    for (const [i, cells] of tab.slice(1).entries()) {
      const [run, method, p, r, f] = cells;
      if (cells.length !== 5 || String(i + 1) !== run || !method) throw new Error('Changed CU-UD run order');
      const [precision, recall, score] = [p, r, f].map(fraction);
      if (run === '3') {
        const m = best.metrics!;
        if (Math.max(Math.abs(precision - m.precision), Math.abs(recall - m.recall), Math.abs(score - best.score)) > 0.000101) {
          throw new Error('CU-UD team and organizer results disagree');
        }
        best.metrics = { ...m, teamPrecision: precision, teamRecall: recall, teamF1: score };
        best.setting += ', ' + method;
      } else {
        rows.push({ model: best.model, submitter: best.submitter, setting: 'DrugProt-M, team 3, run ' + run + ', ' + method,
          score, metrics: { precision, recall }, link });
      }
    }
    await addNlm(rows);
    await addUtHealth(rows);
    await addKu(rows);
    await addBibliome(rows);
    await addDescriptionModels(rows);
    return checked(rows, 94);
  },
};
export default board;
