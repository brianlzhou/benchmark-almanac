// Public DrugProt-M team studies. Keep organizer precision where the papers round
// the same result. Match the submission by track, team ID and run before comparing values.
import type { BoardStat, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { text } from '../html.ts';
import { fraction, pmcTable } from './pub-clinical-tables.ts';
import { jatsTable, publishedNumber } from './pub-jats.ts';
import { chartRows } from './transcribed-chart.ts';

const nlm = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9297941/';
export const relationTypes = ['INHIBITOR', 'DIRECT-REGULATOR', 'SUBSTRATE', 'ACTIVATOR', 'INDIRECT-UPREGULATOR',
  'INDIRECT-DOWNREGULATOR', 'ANTAGONIST', 'PRODUCT-OF', 'PART-OF', 'AGONIST', 'AGONIST-ACTIVATOR',
  'SUBSTRATE_PRODUCT-OF', 'AGONIST-INHIBITOR'];
export const relationParts = Object.fromEntries(relationTypes.map((name, i) =>
  ['relation' + i, { name, group: 'Relation type' }]));
export const drugStats: Record<string, BoardStat> = {
  backboneMillions: { name: 'Parameters per backbone', unit: 'millions',
    note: 'KU-AZ reports the parameter count of one BioLM checkpoint. Its main-track systems use ensembles.' },
  vocabSize: { name: 'Backbone vocabulary size', unit: 'count' },
  ensembleSize: { name: 'Ensemble members', unit: 'count' },
  memberF1: { name: 'Mean member micro F1', unit: 'score', better: 'higher',
    note: 'Tang et al. report the mean and standard deviation across five trained models, alongside the vote score.' },
  gain: { name: 'Gain over BioBERT', unit: '%', better: 'higher', note: 'The difference in F1 percentage points reported by Tang et al.' },
  layers: { name: 'Extra attention layers', unit: 'count' },
  syntaxLoss: { name: 'Syntactic loss weight', unit: 'score' },
  learningRate: { name: 'Learning rate', unit: 'score' },
  batch: { name: 'Batch size', unit: 'count' },
  ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12].flatMap(i => [
    ['relation' + i + 'Precision', { name: relationTypes[i] + ' precision', unit: 'score', better: 'higher' as const }],
    ['relation' + i + 'Recall', { name: relationTypes[i] + ' recall', unit: 'score', better: 'higher' as const }],
  ])),
  gpuSeconds: { name: 'GPU seconds per 100 abstracts', unit: 'seconds', better: 'lower',
    note: 'The team reports a common time for BioBERT, BioRoBERTa and BioM-ELECTRA.' },
  cpuSeconds: { name: 'CPU seconds per 100 abstracts', unit: 'seconds', better: 'lower',
    note: 'The team reports a common time for BioBERT, BioRoBERTa and BioM-ELECTRA.' },
};

export function submission(rows: LeaderboardRow[], team: string, id: number, run: number): LeaderboardRow {
  const hits = rows.filter(r => r.submitter === team && r.setting === 'DrugProt-M, team ' + id + ', run ' + run);
  if (hits.length !== 1) throw new Error('Missing DrugProt-M submission by ' + team);
  return hits[0];
}

export async function addNlm(rows: LeaderboardRow[]) {
  const body = await fetchText(nlm);
  const individual = pmcTable(body, 'T2', 7, 7);
  const times = pmcTable(body, 'T3', 10, 4);
  const systems = pmcTable(body, 'T4', 14, 7);
  const breakdown = pmcTable(body, 'T5', 18, 7);
  if (!text(body).includes('using the official evaluation script with micro-averaged scores') ||
      !text(body).includes('Seconds per 100 abstracts') || !text(body).includes('the following five runs as our final submissions') ||
      individual[0].join() !== ',D→P,D→P,D→P,P→D,P→D,P→D' || individual[1].join() !== 'PLM,P,R,F1,P,R,F1' ||
      times[0].join() !== 'Model,Framework,GPU,CPU' ||
      systems[0].join() !== 'Method,Framework,Early stopping,Ensemble,P,R,F1' ||
      systems[2].slice(-3).join() !== individual[5].slice(-3).join() ||
      breakdown[1].slice(2).join() !== 'Humboldt,NLM-NCBI,KU-AZ,NLM-NCBI -single,NLM-NCBI -ensemble' ||
      breakdown.slice(-3).map(r => r[0]).join() !== 'Overall-Precision,Overall-Recall,Overall-F1' ||
      relationTypes.some((name, i) => name !== breakdown[2 + i][0])) throw new Error('Changed DrugProt NLM-NCBI tables');

  function annotate(row: LeaderboardRow, column: number) {
    const m = row.metrics!;
    [m.precision, m.recall, row.score].forEach((score, i) => {
      if (Math.abs(score - fraction(breakdown[15 + i][column])) > 0.00051) throw new Error('Changed DrugProt result ' + row.model);
    });
    relationTypes.forEach((_, i) => {
      const cell = breakdown[2 + i][column];
      // The authors only reproduce three of KU-AZ's relation scores.
      if (column === 4 && i >= 3 && cell === '–') return;
      m['relation' + i] = fraction(cell);
    });
  }
  const best = submission(rows, 'NLM-NCBI', 18, 5);
  annotate(submission(rows, 'Humboldt', 15, 1), 2);
  annotate(best, 3);
  annotate(submission(rows, 'KU-AZ', 13, 2), 4);

  const checkpoints = ['PubMedBERT base', 'BioBERT large v1.1', 'BioRoBERTa large', 'BioM-ELECTRA large', 'BioM-ALBERT xxlarge'];
  const models = ['PubmedBERT', 'BioBERT', 'BioRoBERTa', 'BioM-ELECTRA', 'BioM-ALBERT'];
  function single(i: number, framework: number, results: string[]) {
    const method = ['Text classification', 'Sequence labeling (D→P)', 'Sequence labeling (P→D)'][framework];
    const [label, name, gpu, cpu] = times[(i === 0 ? 1 : i === 4 ? 7 : 4) + framework];
    const [precision, recall, score] = results.map(fraction);
    if (individual[i + 2][0] !== models[i] || !label.split('/').includes(models[i]) || name !== method) {
      throw new Error('Unexpected DrugProt time or model');
    }
    const row: LeaderboardRow = { model: best.model, submitter: best.submitter, score,
      setting: 'DrugProt-M, ' + checkpoints[i] + ', ' + method + ', DevES, standard loss',
      link: nlm + (framework ? '#T2' : '#T4'),
      metrics: { precision, recall, gpuSeconds: publishedNumber(gpu), cpuSeconds: publishedNumber(cpu) } };
    if (i === 3 && framework === 2) annotate(row, 5);
    rows.push(row);
  }
  individual.slice(2).forEach((r, i) => {
    single(i, 1, r.slice(1, 4));
    single(i, 2, r.slice(4));
  });
  if (systems[1][1] !== 'BioM-ELECTRA in TC' || systems[2][1] !== 'BioM-ELECTRA in SL (standard loss)') {
    throw new Error('Changed BioM-ELECTRA systems');
  }
  single(3, 0, systems[1].slice(-3));

  // Runs 1–5 were the five official submissions. The authors identify Run 10
  // as their final post-challenge ensemble. Other loss comparisons are omitted.
  for (const run of [1, 2, 3, 4, 5, 10]) {
    const [label, framework, stopping, ensemble, p, r, f] = systems[2 + run];
    if (label !== 'Run ' + run || !framework || !stopping || !ensemble) throw new Error('Changed NLM-NCBI run ' + run);
    const method = [framework.replace('SL', 'sequence labeling').replace('TC', 'text classification'), stopping, ensemble].join(', ');
    const [precision, recall, score] = [p, r, f].map(fraction);
    if (run === 5) {
      if (systems[7].slice(-3).join() !== breakdown.slice(-3).map(r => r[3]).join()) throw new Error('NLM-NCBI run 5 mismatch');
      best.setting += ', ' + method;
      best.link = nlm + '#T4';
    } else {
      const setting = (run === 10 ? 'DrugProt-M, revised ensemble, run ' : 'DrugProt-M, team 18, run ') + run + ', ' + method;
      const row = { model: best.model, submitter: best.submitter, setting, score, metrics: { precision, recall }, link: nlm + '#T4' };
      if (run === 10) annotate(row, 6);
      rows.push(row);
    }
  }
}

const percent = (v: string) => Number(publishedNumber(v, 100) + 'e-2');
function large(rows: LeaderboardRow[], team: string, id: number, run: number) {
  const matches = rows.filter(r => r.submitter === team && r.setting === 'DrugProt-L, team ' + id + ', run ' + run);
  if (matches.length !== 1) throw new Error('Missing DrugProt-L submission ' + team);
  return matches[0];
}

export async function addUtHealth(rows: LeaderboardRow[]) {
  // Das et al. Table 3 lists the two tracks in different method orders. Table 4
  // groups MT and LS by method. There is no printed AGONIST-ACTIVATOR row.
  const url = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13034061/';
  const body = await fetchText(url);
  const results = pmcTable(body, 'T3', 8, 9);
  const details = pmcTable(body, 'T4', 15, 11);
  const groups = ['BioM- ALBERT 1', 'Stacking', 'Voting w FM', 'Voting w MF', 'Voting'];
  if (results[0][1] !== 'Main Track Test Set' || results[0][5] !== 'Large-Scale Test Set' ||
      results[2].join() !== 'Run_ID,Run Name,Precision,Recall,F1,Run Name,Precision,Recall,F1' ||
      details[0].slice(1).join() !== groups.flatMap(g => [g, g]).join() || details[2].slice(1).join() !== Array(5).fill('MT,LS').join() ||
      !text(body).includes('extract 13 different types')) throw new Error('Unexpected UTHealth DrugProt results');
  const names = ['BioM-ALBERT 1', 'J48 stacking', 'Weighted voting, fold-first', 'Weighted voting, model-first', 'Overall voting'];
  const best = submission(rows, 'UTHealth', 7, 2);
  for (const [index, r] of results.slice(3).entries()) {
    const run = index + 1;
    if (r[0] !== String(run)) throw new Error('UTHealth submission number changed');
    for (const track of [0, 1]) {
      const method = (track ? [0, 1, 2, 3, 4] : [2, 3, 4, 1, 0])[index];
      const offset = 1 + track * 4;
      if (r[offset].replaceAll(' ', '') !== ['BioM-AB1', 'Stacking', 'Voting/FM', 'Voting/MF', 'Voting'][method]) {
        throw new Error('UTHealth method changed');
      }
      const [precision, recall, score] = r.slice(offset + 1, offset + 4).map(fraction);
      let row: LeaderboardRow;
      if (track || run === 2) {
        row = track ? large(rows, 'UTHealth-CCC', 7, run) : best;
        if (Math.max(Math.abs(score - row.score), Math.abs(precision - row.metrics!.precision), Math.abs(recall - row.metrics!.recall)) > 0.00055) {
          throw new Error('UTHealth team scores differ from organizers');
        }
        row.setting += ', ' + names[method];
      } else {
        row = { model: best.model, submitter: best.submitter, setting: 'DrugProt-M, team 7, run ' + run + ', ' + names[method],
          score, metrics: { precision, recall }, link: url + '#T3' };
        rows.push(row);
      }
      const found = new Set<number>();
      for (const detail of details.slice(3)) {
        const j = relationTypes.indexOf(detail[0]);
        if (j === -1 || j === 10 || found.has(j)) throw new Error('Unexpected UTHealth relation: ' + detail[0]);
        found.add(j);
        row.metrics!['relation' + j] = fraction(detail[1 + method * 2 + track]);
      }
    }
  }
}

export async function addKu(rows: LeaderboardRow[]) {
  const url = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10407973/';
  const body = await fetchText(url);
  const backbone = pmcTable(body, 'T2', 4, 7);
  const parameters = /^(\d+) million \(large\)$/.exec(backbone[3][2]);
  if (backbone[0][2] !== 'No. of parameters' || backbone[0][5] !== 'Vocab size' ||
      backbone[3][0] !== 'BioLM' || backbone[3][1] !== 'RoBERTa' || !parameters || !/^\d{2} \d{3}$/.test(backbone[3][5])) {
    throw new Error('Unknown KU-AZ backbone');
  }
  const info = { backboneMillions: Number(parameters[1]), vocabSize: Number(backbone[3][5].replace(' ', '')) };
  const t = pmcTable(body, 'T5', 7, 12);
  const l = pmcTable(body, 'T6', 5, 6);
  const fields = 'F 1 % (All),F 1 % (INHI),F 1 % (DIR),F 1 % (SUBS)';
  if (t[1].join() !== 'runID,Augumented,Data,#Models,' + fields + ',Rec % (All),Rec % (INHI),Rec % (DIR),Rec % (SUBS)' ||
      l[1].join() !== 'runID (large),Augmented,' + fields || !text(body).includes('Evaluated by the organizers') ||
      !text(body).includes('5-Best-CTD') || !text(body).includes('The backbone model (language model) for all submissions was BioLM')) {
    throw new Error('Unexpected KU-AZ submissions');
  }
  const best = submission(rows, 'KU-AZ', 13, 2);
  for (const [i, r] of t.slice(2).entries()) {
    const [run, flag, data, size] = r;
    if (run !== String(i + 1) || [flag, data, size].join() !== ['X,Train,10', 'X,Train+Dev,10', 'O,Train,5', 'O,Train+Dev,5', 'O,Train,10'][i]) {
      throw new Error('Unknown KU-AZ run');
    }
    const suffix = ', BioLM, ' + (flag === 'O' ? 'CTD augmentation' : 'no augmentation') +
      (run === '5' ? ', best checkpoints' : ', ' + data);
    const [score, recall] = [r[4], r[8]].map(percent);
    let row: LeaderboardRow;
    if (run === '2') {
      row = best;
      const m = row.metrics!;
      if (Math.max(Math.abs(row.score - score), Math.abs(m.recall - recall)) > 0.000101) throw new Error('Changed KU-AZ totals');
      m.teamF1 = score;
      m.teamRecall = recall;
      row.setting += suffix;
    } else {
      row = { model: best.model, submitter: best.submitter, setting: 'DrugProt-M, team 13, run ' + run + suffix,
        score, metrics: { recall }, link: url + '#T5' };
      rows.push(row);
    }
    Object.assign(row.metrics!, info);
    row.metrics!.ensembleSize = Number(size);
    for (const j of [0, 1, 2]) {
      const key = 'relation' + j;
      const detail = percent(r[5 + j]);
      if (key in row.metrics! && Math.abs(row.metrics![key] - detail) > 0.00051) throw new Error('Changed KU-AZ relation');
      row.metrics![key] = detail;
      row.metrics![key + 'Recall'] = percent(r[9 + j]);
    }
  }
  for (const [i, r] of l.slice(2).entries()) {
    const row = large(rows, 'KU-AZ', 13, i + 1);
    const name = ['1-BioLM-CTD-lr1e5-filter', '2-BioLM-CTD-lr5e6-filter', '3-BioLM-lr2e5-filter'][i];
    if (!text(body).includes(name) || r[0] !== String(i + 1) || r[1] !== (i < 2 ? 'O' : 'X') ||
        Math.abs(percent(r[2]) - row.score) >= 0.0001) throw new Error('Changed KU-AZ large-scale submission');
    row.setting += ', ' + name;
    Object.assign(row.metrics!, info);
    row.params = info.backboneMillions / 1000;
    row.metrics!.learningRate = [1e-5, 5e-6, 2e-5][i];
    [0, 1, 2].forEach(j => { row.metrics!['relation' + j] = percent(r[3 + j]); });
  }
}

export async function addBibliome(rows: LeaderboardRow[]) {
  const xml = await fetchText('https://www.ebi.ac.uk/europepmc/webservices/rest/PMC9408061/fullTextXML');
  const url = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9408061/';
  const challenge = jatsTable(xml, 'T3', 7, 4);
  const params = jatsTable(xml, 'T5', 8, 4);
  const table = jatsTable(xml, 'T6', 18, 4);
  const prose = text(xml);
  const models = ['BioBERT', 'SciBERT', 'BioBERT (+ extra layers)', 'CE-BioBERT', 'CT-BioBERT', 'Late-Fusion', 'MTS-BioBERT'];
  if (!prose.includes('set the batch size to 16') || !prose.includes('standard deviation calculated over five independent runs') ||
      !prose.includes('test each model type on the DrugProt test set') ||
      challenge[5][0] !== '#5 Team_21 (Ours)' || params[0].slice(0, 3).join() !== 'Model,LR,EAL' ||
      params.slice(1).map(r => r[0]).join() !== models.join() || table[0].join() !== 'Model,F1 (vote),%,F1 (ave )') {
    throw new Error('Unexpected bibliome results');
  }
  // Table 5 encodes the learning rates as small inline equation images. Check each
  // image, its model row, and its label before using the transcribed number.
  const lr = new Map<number, number>();
  const paramBody = xml.split('<table-wrap id="T5"')[1]?.split('</table-wrap>')[0];
  const formulas = [...(paramBody ?? '').matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)];
  for (const i of [0, 1, 3, 4, 5, 6]) {
    const high = i === 0 || i === 3 || i === 4;
    const filename = 'ILM00' + (65 + i) + '-Latex.gif';
    const path = 'blobs/3d49/9408061/' + (high ? 'e783affb1806/' : 'b387d21f58f9/') + filename;
    const sha = high ? 'a4ff771a9ec26c42b46ad82e8c2c73ee4afe3cff4f056f6fa2464f81b0d27d40' : 'bfa96c7a48603f2a72a5ed530a985d7e0db5236339616d6a10eeb71874bd38b3';
    if (!formulas[i + 1]?.[1].includes(path)) throw new Error('Changed bibliome rate image ' + filename);
    await chartRows('https://cdn.ncbi.nlm.nih.gov/pmc/' + path, sha, []);
    lr.set(i, high ? 2e-5 : 1e-5);
  }
  const best = submission(rows, 'bibliome', 21, 2);
  if (percent(challenge[5][3]) !== best.score || percent(table[11][1]) !== best.score ||
      table[11][0] !== 'BioBERT + SciBERT' || !prose.includes('our best result was obtained with an ensemble system containing BioBERT and SciBERT')) {
    throw new Error('Unexpected bibliome challenge entry');
  }
  best.setting += ', BioBERT + SciBERT';
  const gain = (s: string) => {
    if (!/^[+−]\d+\.\d+$/.test(s)) throw new Error('Unexpected bibliome vote gain');
    return Number(s.replace('−', '-'));
  };
  // The two extra-layer-only controls are omitted. The same winning combination
  // appears in both the organizer and team tables and is only counted once.
  best.metrics!.gain = gain(table[11][2]);
  for (const index of [2, 3, 6, 7, 8, 9, 14, 15, 16, 17]) {
    const [name, f, delta, mean] = table[index];
    const combined = index >= 14;
    const id = combined ? index - 11 : index < 4 ? index - 2 : index - 3;
    if (name !== (combined ? 'BioBERT + ' : '') + models[id]) throw new Error('Bibliome row changed');
    const metrics: Record<string, number> = { batch: 16 };
    if (index !== 2) metrics.gain = gain(delta);
    if (!combined) {
      const avg = /^(\d+\.\d+) (\d+\.\d+)$/.exec(mean);
      if (!avg) throw new Error('Missing mean and SD for ' + name);
      metrics.ensembleSize = 5;
      metrics.learningRate = lr.get(id)!;
      metrics.memberF1 = percent(avg[1]);
      metrics.memberF1Sd = percent(avg[2]);
      const [, , layers, weight] = params[id + 1];
      if (layers !== '–') metrics.layers = publishedNumber(layers);
      if (weight !== '–') metrics.syntaxLoss = fraction(weight);
    } else if (mean) throw new Error('Unexpected combined model average');
    rows.push({ model: best.model, submitter: best.submitter, setting: 'DrugProt-M, post-challenge majority vote, ' + name,
      score: percent(f), metrics, link: url + '#T6' });
  }
}

// Aldahdooh et al. report micro F1 over all 13 classes. Figure 5 prints
// precision, recall and F1 for 11 of them. Never impute the other two.
const captions = ['SBE', 'GDE', 'CDE', 'CGDE', 'SFTDE'];
const descriptions = ['sentence-only RoBERTa', 'gene descriptions', 'chemical descriptions',
  'chemical and gene descriptions', 'gene descriptions and protein sequence features'];
const barChart = 'https://cdn.ncbi.nlm.nih.gov/pmc/blobs/d15e/11293871/24367c92d8d8/vbae106f4.jpg';
const heatmap = 'https://cdn.ncbi.nlm.nih.gov/pmc/blobs/d15e/11293871/666c53a78f0f/vbae106f5.jpg';
const chartSHA = '4f4165508b8487e91ad76b57b932e4aa7edbfcf958bba140083890a8c3859c65';
const classSHA = '2374438921b2bfe00abd9d11f458d7512b8e2019d0b0f84ef447fe762d9be1fa';
// Figure 5. Within each line: five precision, five recall, five F1 labels.
const labels = [
  [91.4, 89.0, 88.0, 90.6, 89.0, 90.8, 94.8, 95.4, 94.1, 94.8, 91.1, 91.8, 91.5, 92.3, 91.8],
  [93.5, 87.9, 88.0, 90.1, 89.8, 83.3, 88.0, 88.0, 87.1, 87.9, 88.1, 88.0, 88.0, 88.6, 88.8],
  [91.0, 83.3, 85.1, 81.6, 82.7, 70.3, 79.2, 79.2, 79.2, 80.2, 79.3, 81.2, 82.1, 80.4, 81.4],
  [91.6, 85.4, 83.2, 83.6, 84.6, 68.6, 80.8, 80.2, 81.1, 78.7, 78.4, 83.1, 81.7, 82.4, 81.5],
  [83.7, 74.2, 75.1, 78.3, 74.5, 66.8, 80.9, 79.4, 78.3, 80.1, 74.3, 77.4, 77.2, 78.3, 77.2],
  [84.8, 74.3, 74.9, 80.5, 75.0, 73.4, 83.9, 84.5, 80.3, 83.9, 78.7, 78.8, 79.4, 80.4, 79.2],
  [82.1, 73.1, 71.2, 70.0, 72.1, 58.3, 75.0, 80.3, 82.0, 70.2, 68.2, 74.0, 75.5, 75.6, 71.1],
  [83.2, 79.3, 75.8, 76.2, 76.0, 50.8, 68.8, 70.2, 72.5, 68.1, 63.1, 73.7, 72.9, 74.3, 71.8],
  [87.5, 76.8, 72.1, 74.2, 72.7, 51.8, 65.4, 64.7, 67.3, 62.3, 65.1, 70.6, 68.2, 70.6, 67.1],
  [77.0, 65.5, 67.3, 66.7, 68.7, 48.1, 75.7, 75.1, 77.3, 75.1, 59.2, 70.3, 71.0, 71.6, 71.8],
  [0, 0, 0, 100, 100, 0, 0, 0, 100, 33.3, 0, 0, 0, 100, 50.0],
];

export async function addDescriptionModels(rows: LeaderboardRow[]) {
  const xml = await fetchText('https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11293871/fullTextXML');
  const comparison = jatsTable(xml, 'vbae106-T1', 13, 6);
  const prose = text(xml);
  const results = /CGDE model achieved the highest F 1 score of ([\d.]+), followed by the GDE model with ([\d.]+), the CDE model with ([\d.]+), and the SFTDE model with ([\d.]+)\. Additionally, the SBE model exhibited an F 1 score of (\d+)\./.exec(prose);
  const ids = [6, 0, 9, 3, 4, 5, 8, 1, 2, 7, 12];
  if (!results || !prose.includes('featuring 13 distinct categories') || !prose.includes('micro-averaged F 1 score on the hidden test set') ||
      !prose.includes('Humboldt (CDE)') || !xml.includes('vbae106f4.jpg') || !xml.includes('vbae106f5.jpg') ||
      comparison[0][3] !== 'Humboldt' || comparison[0][5] !== 'Our best model (CGDE)' ||
      ids.some((id, i) => comparison[i + 1][0] !== relationTypes[id])) throw new Error('DrugProt descriptions paper changed');
  const scores = [77, 80.1, 79.7, 80.6, 79.5];
  const printed = await chartRows(barChart, chartSHA, captions.map((model, i) => ({ model, score: percent(String(scores[i])) })));
  const systems = await chartRows(heatmap, classSHA, printed);
  const humboldt = submission(rows, 'Humboldt', 15, 1);
  if (percent(comparison[12][5]) !== systems[3].score || percent(comparison[12][3]) !== systems[2].score ||
      Math.abs(humboldt.score - systems[2].score) > 0.0005) throw new Error('DrugProt CDE or CGDE result changed');
  for (const [index, { model, score }] of systems.entries()) {
    if (percent(results[[5, 2, 3, 1, 4][index]]) !== score) throw new Error('Changed hidden test result ' + model);
    const metrics: Record<string, number> = {};
    ids.forEach((id, i) => {
      const key = 'relation' + id;
      if (Number(comparison[i + 1][5]) !== labels[i][13] || Number(comparison[i + 1][3]) !== labels[i][12] ||
          humboldt.metrics![key] !== percent(String(labels[i][12]))) throw new Error('Inconsistent per-label F1');
      metrics[key + 'Precision'] = percent(String(labels[i][index]));
      metrics[key + 'Recall'] = percent(String(labels[i][5 + index]));
      if (model !== 'CDE') metrics[key] = percent(String(labels[i][10 + index]));
    });
    // The paper identifies CDE as its Humboldt comparator and reproduces all
    // 11 F1 values. Preserve that column's printed P/R once alongside the comparator.
    if (model === 'CDE') {
      Object.assign(humboldt.metrics!, metrics);
      humboldt.setting += ', chemical description ensemble (CDE)';
    } else {
      rows.push({ model: model + ' (DrugProt)', submitter: 'Aldahdooh et al.', score, metrics,
        setting: 'DrugProt-M, ' + descriptions[index] + ' ensemble', link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11293871/#vbae106-F4' });
    }
  }
}
