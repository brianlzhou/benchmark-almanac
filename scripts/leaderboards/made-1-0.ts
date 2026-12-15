// The joint MADE task starts with raw notes. It requires both correct entities and correct relations.
// Table 6 lists four teams. The organizers evaluate two new voting systems on the same task in Table 11.
// Table 10 prints "Drugname –Route" twice. Keep both rows by position without guessing a replacement label.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fraction, pmcTable } from '../lib/boards/pub-clinical-tables.ts';

const feed = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6860017/';
const labels = ['ADE – Drugname', 'SSD – Severity', 'Drugname –Route', 'Drugname –Dosage',
  'Drugname –Duration', 'Drugname –Route', 'Indication –Drugname'];
const names = labels.map((label, i) => label.replace(/ *– */g, ' and ') + (label.endsWith('Route') ? ' (Table 10, row ' + (i + 1) + ')' : ''));
const li = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6288593/';
const pipelineRelations = ['Route-Medication', 'Dosage-Medication', 'Duration-Medication', 'Frequency-Medication'];
const auxiliary = ['Entity recognition', ...pipelineRelations];
function percent(value: string): number {
  if (!/^\d{2}\.\d$/.test(value)) throw new Error('Expected a MADE percentage');
  return fraction('0.' + value.replace('.', ''));
}
const board: Leaderboard = {
  benchmark: 'made-1-0', static: 'paper', url: feed + '#T6', feed,
  terms: 'PMC hosts the organizers’ manuscript and the team studies. Article copyrights and PMC terms apply.',
  headline: 'Joint micro F1 requires both the entities and their relation to match. The organizers scored standard runs on 213 test notes.',
  parts: Object.fromEntries(names.map((name, i) => ['relation' + i, { name, group: 'Relation type' }])),
  stats: {
    ...Object.fromEntries(auxiliary.flatMap((name, i) => ['Precision', 'Recall', 'F1'].map(field =>
      [(i ? 'pipeline' + i : 'entity') + field, { name: name + ' ' + (field === 'F1' ? field : field.toLowerCase()),
        unit: 'score', better: 'higher' }]))),
    recall: { name: 'Micro recall', unit: 'score', better: 'higher' },
    precision: { name: 'Micro precision', unit: 'score', better: 'higher' },
    ...Object.fromEntries(names.flatMap((name, i) => ['Recall', 'Precision'].map(k =>
      ['relation' + i + k, { name: name + ' ' + k.toLowerCase(), unit: 'score', better: 'higher' }]))),
  },
  async fetch() {
    const body = await fetchText(feed);
    const [header, ...teams] = pmcTable(body, 'T6', 5, 5);
    const [groups, measures, ...details] = pmcTable(body, 'T10', 9, 7);
    const [votes, fields, ...tasks] = pmcTable(body, 'T11', 5, 7);
    const cols = 'Recall|Precision|F-score|Recall|Precision|F-score';
    if (header.join('|') !== 'Ranking|Team Names|Recall|Precision|F-score' ||
        groups[1] !== 'Best Submission' || groups[4] !== 'Top 3 Ensemble' || votes[1] !== 'Top 3 teams' || votes[4] !== 'All Teams' ||
        measures.slice(1).join('|') !== cols || fields.slice(1).join('|') !== cols || tasks[2][0] !== 'Task 3:NER-RI' ||
        details.some((r, i) => r[0] !== labels[i])) throw new Error('MADE joint evaluation columns changed');
    function row(model: string, cells: string[], start: number, detail?: number): LeaderboardRow {
      const [recall, precision, score] = cells.slice(start, start + 3).map(fraction);
      const metrics: Record<string, number> = { recall, precision };
      if (detail !== undefined) details.forEach((r, i) => {
        const key = 'relation' + i;
        metrics[key + 'Recall'] = fraction(r[detail]);
        metrics[key + 'Precision'] = fraction(r[detail + 1]);
        metrics[key] = fraction(r[detail + 2]);
      });
      return { model, score, metrics };
    }
    const systems: LeaderboardRow[] = teams.map((cells, i) => {
      const team = cells[1].replace(/\s*\[\s*\d+\s*\]$/, '');
      if (cells[0] !== String(i + 1)) throw new Error('Unexpected MADE team order');
      return { ...row(team, cells, 2, i === 0 ? 1 : undefined), setting: 'Best standard run', submitter: team };
    });
    const names = systems.map(r => r.model);
    systems.push(
      { ...row('MADE top three teams', tasks[2], 1, 4), models: names.slice(0, 3), setting: 'Majority vote', link: feed + '#T11' },
      { ...row('MADE all teams', tasks[2], 4), models: names, setting: 'Majority vote', link: feed + '#T11' },
    );

    const madex = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6402874/';
    const florida = await fetchText(madex);
    const integrated = pmcTable(florida, 'T8', 4, 4);
    if (integrated[1].join() !== ',Precision,Recall,F1-score' || integrated[2][0] !== 'RNN-2+SVM' ||
        integrated[3][0] !== 'RNN-2+RF' || !text(florida).includes('a test set of 213 notes') ||
        !text(florida).includes('post-challenge evaluation using the official evaluation scripts')) {
      throw new Error('Changed MADEx integrated test results');
    }
    for (const [name, ...cells] of integrated.slice(2)) {
      const [precision, recall, score] = cells.map(fraction);
      systems.push({ model: 'MADEx', setting: 'Post-challenge, ' + name, submitter: 'University of Florida',
        score, metrics: { precision, recall }, link: madex + '#T8' });
    }

    const revised = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6373386/';
    const utah = await fetchText(revised);
    const final = pmcTable(utah, 'Tab7', 2, 4);
    const combined = pmcTable(utah, 'Tab10', 4, 2);
    const original = pmcTable(utah, 'Tab11', 11, 4);
    if (final[0].join() !== 'Relation category,Precision,Recall,F1' || final[1][0] !== 'Overall micro' ||
        !text(utah).includes('final integrated model on the final 213 evaluation documents') ||
        combined[3][0] !== 'Task 3—Integrated system' || combined[3][1] !== final[1][3] ||
        original[10][0] !== combined[3][0] || original[10][1] !== 'University of Utah' ||
        systems[2].model !== 'UofUtah-Patterson' || (systems[2].score * 100).toFixed(1) !== original[10][3]) {
      throw new Error('Changed Utah MADE task 3 comparison');
    }
    const [precision, recall, score] = final[1].slice(1).map(percent);
    systems.push({ model: systems[2].model, submitter: systems[2].submitter, setting: 'Revised integrated system',
      score, metrics: { precision, recall }, link: revised + '#Tab7' });
    // Li et al. report four complete systems. Table 2 gives the mean across five runs.
    // Table 5 names the pipeline for four relation types. Tables 3 and 4 do not name a model.
    const manuscript = await fetchText(li);
    const description = text(manuscript);
    const comparison = pmcTable(manuscript, 'table1', 5, 4);
    const results = pmcTable(manuscript, 'table2', 6, 7);
    const partial = pmcTable(manuscript, 'table5', 6, 7);
    const methods = ['Pipeline', 'HardMTL a', 'RegMTL b', 'LearnMTL c'];
    const approaches = ['BiLSTM-CRF and BiLSTM-Attention', 'Hard parameter sharing',
      'Soft parameter sharing by regularization', 'Soft parameter sharing by task relation learning'];
    if (!description.includes('876 notes for training and 213 notes for testing') ||
        !description.includes('in an end-to-end manner') || !description.includes('means of 5 runs of each model') ||
        !description.includes('microaveraged P, R, and F1s of all entity or relation types') ||
        comparison[4][0] !== 'Our Best (HardMTL c )' || comparison[4][3] !== results[3][6] ||
        results[0][1] !== 'Entity recognition' || results[0][4] !== 'Relation extraction' ||
        results[1].join() !== ',P,R,F1,P,R,F1' || partial[1].join() !== results[1].join() ||
        partial[0][4] !== 'Pipeline model' || methods.some((name, i) => results[i + 2][0] !== name) ||
        pipelineRelations.some((name, i) => partial[i + 2][0] !== name)) throw new Error('Changed Li et al. MADE results');
    for (const [i, row] of results.slice(2).entries()) {
      const [entityPrecision, entityRecall, entityF1, precision, recall, score] = row.slice(1).map(percent);
      const metrics: Record<string, number> = { entityPrecision, entityRecall, entityF1, precision, recall };
      if (i === 0) partial.slice(2).forEach((r, j) => {
        for (const [k, field] of ['Precision', 'Recall', 'F1'].entries()) metrics['pipeline' + (j + 1) + field] = percent(r[4 + k]);
      });
      systems.push({ model: row[0].split(' ')[0] + ' (Li et al., MADE)', submitter: 'Li, Liu and Yu',
        setting: approaches[i], trials: 5, score, metrics, link: li + '#table2' });
    }
    return checked(systems, 13);
  },
};
export default board;
