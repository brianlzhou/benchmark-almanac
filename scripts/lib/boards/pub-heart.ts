// i2b2 2014 Track 2. The organizer table identifies each team's best run.
// Join only named submissions whose micro totals match. Keep differing team values separately.
import type { BoardPart, BoardStat, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { text } from '../html.ts';
import { fraction, pmcTable } from './pub-clinical-tables.ts';
import { jatsTable, publishedNumber } from './pub-jats.ts';

const pmc = (id: string) => 'https://pmc.ncbi.nlm.nih.gov/articles/PMC' + id + '/';
const overall = ['precision', 'recall', 'F1'];
const macro = ['macroPrecision', 'macroRecall', 'macroF1'];
const counts = ['Expected', 'Predicted', 'Correct'];
export const factors = ['Hyperlipidemia', 'Obesity', 'Medication', 'Hypertension', 'Coronary artery disease', 'Family history', 'Smoking', 'Diabetes'];
export const indicators: [number, string[]][] = [
  [4, ['Event', 'Mention', 'Symptom', 'Test']], [7, ['A1c', 'Glucose', 'Mention']],
  [5, ['Absent', 'Present']], [0, ['High cholesterol', 'High LDL', 'Mention']],
  [3, ['High blood pressure', 'Mention']], [1, ['BMI', 'Mention']], [6, ['Current', 'Ever', 'Never', 'Past', 'Unknown']],
];
const factorKeys = factors.map((_, i) => 'factor' + i);
const timeGroups = ['CAD', 'Diabetes', 'Hyperlipidemia', 'Hypertension', 'Medication', 'Obesity', 'All risk factors'];
const times = ['Before DCT', 'During DCT', 'After DCT'];
const medicines = ['ACE inhibitors', 'ACE inhibitors ARBs', 'Amylin', 'Antidiabetes Medications', 'Aspirin', 'Beta-blockers',
  'Calcium-channel blockers', 'DPP-4 inhibitors', 'Ezetimibe', 'Fibrates', 'GLP-1 agonists', 'Insulin', 'Meglitinides',
  'Metformin', 'Niacin', 'Nitrates', 'Obesity', 'Statins', 'Sulfonylureas', 'Thiazide Diuretics', 'Thiazolidinediones', 'Thienopyridines'];
const evidence = ['Token-level clinical entity', 'Sentence-level clinical fact', 'Sentence-level clinical condition'];
export const heartParts: Record<string, BoardPart> = {};
export const heartStats: Record<string, BoardStat> = {};
const score = (name: string, note?: string): BoardStat => ({ name, unit: 'score', better: 'higher', ...(note ? { note } : {}) });
function countFields(key: string, label: string) {
  for (const count of counts) heartStats[key + count] = { name: label + ' ' + count.toLowerCase(), unit: 'count' };
}
function part(key: string, name: string, group: string, hasMacro = true, hasCounts = false) {
  heartParts[key] = { name, group };
  const label = group === 'Risk factor' ? name : group + ' / ' + name;
  heartStats[key + 'Precision'] = score(label + ' precision');
  heartStats[key + 'Recall'] = score(label + ' recall');
  if (hasMacro) macro.forEach((suffix, i) => { heartStats[key + 'M' + suffix.slice(1)] = score(label + ' macro ' + overall[i]); });
  if (hasCounts) countFields(key, label);
}
macro.forEach((key, i) => { heartStats[key] = score('Macro ' + overall[i]); });
factors.forEach((name, i) => {
  part(factorKeys[i], name, 'Risk factor', true, true);
  heartStats[factorKeys[i] + 'Records'] = { name: name + ' records', unit: 'count', note: 'Kaiser reports tag counts under Records.' };
  heartStats[factorKeys[i] + 'Frequency'] = { name: name + ' frequency', unit: 'count', note: 'Frequency in the Manchester team report.' };
});
for (const [i, names] of indicators) names.forEach((name, j) => part('indicator' + i + '_' + j, name, factors[i], true, true));
medicines.forEach((name, i) => part('med' + i, name, 'Medication'));
part('arb', 'ARB', 'Medication', false);
part('diuretic', 'Diuretic', 'Medication', false);
part('waist', 'Waist circumference', 'Obesity');
timeGroups.forEach((name, i) => times.forEach((time, j) => part('time' + i + '_' + j, time, name + ' by document creation time')));
evidence.forEach((name, i) => part('evidence' + i, name, 'Evidence type', false, true));
for (const [key, name] of [['med0', 'ACE inhibitor'], ['arb', 'ARB'], ['med4', 'Aspirin'], ['med5', 'Beta blocker']]) countFields(key, name);
countFields('total', 'Total annotations');
heartStats.totalFrequency = { name: 'Overall frequency', unit: 'count', note: 'The Manchester report gives this total in Table 6.' };
heartStats.teamObesity = score('Team-reported obesity F1', 'Manchester reports 84.66%. The organizers list 0.8486.');
heartStats.teamAbsent = score('Team-reported family history absent F1', 'Nottingham reports 0.954. The organizers list 0.9776.');
heartStats.familyAccuracy = score('Family history accuracy');
heartStats.smokingAccuracy = score('Smoking status accuracy');
heartParts.factor3.note = 'Harbin and the organizers both print 0.9715. It exceeds the precision and recall in Harbin Table 4.';
heartParts.med15.note = 'NLM Table 6 prints the same F1 as for niacin, despite different precision and recall.';
heartParts.diuretic.note = 'The reported NLM F1 exceeds the reported precision and recall.';

type Row = LeaderboardRow;
type Metrics = Record<string, number>;
const pct = (v: string) => Number(publishedNumber(v, 100) + 'e-2');
function addMacro(m: Metrics, values: string[], key = '') {
  if (values.length !== 3) throw new Error('Expected three macro measures');
  values.forEach((v, i) => {
    const name = key ? key + 'M' + macro[i].slice(1) : macro[i];
    if (name in m && m[name] !== fraction(v)) throw new Error('Mismatched macro ' + name);
    m[name] = fraction(v);
  });
}
function measure(m: Metrics, key: string, cells: string[], scale = fraction, tolerance = 1e-10) {
  if (!heartParts[key] || cells.length !== 3) throw new Error('Invalid i2b2 indicator ' + key);
  const [p, r, f] = cells.map(scale);
  m[key + 'Precision'] = p;
  m[key + 'Recall'] = r;
  if (key in m && Math.abs(m[key] - f) > tolerance) {
    if (key === 'factor1' && scale === pct && m[key] === 0.8486 && cells[2] === '84.66') m.teamObesity = f;
    else if (key === 'indicator5_0' && m[key] === 0.9776 && cells[2] === '0.954') m.teamAbsent = f;
    else throw new Error('Risk factor disagrees with organizers: ' + key);
  } else if (!(key in m)) m[key] = f;
}
function count(value: string) {
  if (!/^(?:\d{1,3}(?:,\d{3})*|\d+)$/.test(value)) throw new Error('Invalid count ' + value);
  return Number(value.replace(/,/g, ''));
}
function checkMicro(row: Row, cells: string[], scale = fraction, tolerance = 1e-10) {
  const values = [row.metrics!.precision, row.metrics!.recall, row.score];
  if (cells.length !== 3 || values.some((v, i) => Math.abs(v - scale(cells[i])) > tolerance)) {
    throw new Error('Risk factor totals do not match ' + row.model);
  }
}
function run(team: Pick<Row, 'model' | 'submitter'>, setting: string, link: string, values: string[]): Row {
  const [precision, recall, score] = values.map(fraction);
  if (values.length !== 3) throw new Error('Expected three micro measures');
  return { model: team.model, submitter: team.submitter, setting, link, score, metrics: { precision, recall } };
}
function order(table: string[][], labels: string[]) {
  if (labels.length !== table.length || labels.some((s, i) => table[i][0] !== s)) throw new Error('Changed i2b2 labels ' + labels[0]);
}
function team(rows: Row[], key: string) {
  const matches = rows.filter(r => r.model === key + ' (i2b2 2014)');
  if (matches.length !== 1) throw new Error('Unknown or duplicate i2b2 team ' + key);
  return matches[0];
}

async function nlm(rows: Row[]) {
  const url = pmc('4988795');
  const body = await fetchText(url);
  const totals = pmcTable(body, 'T5', 11, 7);
  const details = pmcTable(body, 'T6', 43, 5);
  if (totals[0].join() !== 'System,Micro,Micro,Micro,Macro,Macro,Macro' || totals[1].join() !== 'System,P,R,F 1,P,R,F 1' ||
      details[0].join() !== 'Type,Risk Factor,P,R,F 1' || !text(body).includes('a set of 52 low-precision triggers')) {
    throw new Error('Changed NLM risk factor study');
  }
  order(totals.slice(2, 8), ['NLM Run #2 (1st)', 'Harbin (2nd)', 'Kaiser Permanente (3rd)', 'Linguamatics (4th)', 'NLM Run #1', 'Nottingham (5th)']);
  const winner = team(rows, 'NLM');
  winner.setting = 'Run 2, ' + winner.setting + ', excludes glucose and 52 low-precision triggers';
  const first = run(winner, 'Run 1, additional annotation, lexicon, rules and SVMs', url + '#T5', totals[6].slice(1, 4));
  [winner, team(rows, 'Harbin-Grad'), team(rows, 'Kaiser'), team(rows, 'Linguamatics'), first, team(rows, 'Nottingham')].forEach((row, i) => {
    checkMicro(row, totals[i + 2].slice(1, 4));
    addMacro(row.metrics!, totals[i + 2].slice(4));
  });
  const m = winner.metrics!;
  const labels = ['Mention', 'A1C', 'Glucose', 'ALL', 'Mention', 'Event', 'Test Result', 'Symptom', 'ALL', 'Mention', 'Cholesterol', 'LDL', 'ALL',
    'Mention', 'Blood Pressure', 'ALL', 'Mention', 'BMI', 'ALL', 'Present', 'Accuracy', 'Status', 'ACE Inhibitor', 'Amylin', 'Anti Diabetes',
    'ARB', 'Aspirin', 'Beta Blocker', 'Calcium Channel Blocker', 'Diuretic', 'DPP4 Inhibitor', 'Ezetimibe', 'Fibrate', 'Insulin', 'Metformin',
    'Niacin', 'Nitrate', 'Statin', 'Sulfonylurea', 'Thiazolidinedione', 'Thienopyridine', 'ALL'];
  const keys = ['indicator7_2', 'indicator7_0', '', 'factor7', 'indicator4_1', 'indicator4_0', 'indicator4_3', 'indicator4_2', 'factor4',
    'indicator0_2', 'indicator0_0', 'indicator0_1', 'factor0', 'indicator3_1', 'indicator3_0', 'factor3', 'indicator1_1', 'indicator1_0',
    'factor1', 'indicator5_1', 'familyAccuracy', 'smokingAccuracy', 'med0', '', '', 'arb', 'med4', 'med5', 'med6', 'diuretic', 'med7',
    'med8', 'med9', 'med11', 'med13', 'med14', 'med15', 'med17', 'med18', 'med20', 'med21', 'factor2'];
  if (details.slice(1).map(r => r[0]).filter(Boolean).join() !== 'Diabetes,CAD,Hyperlipidemia,Hypertension,Obesity,Family History,Smoking,Medication') {
    throw new Error('Changed NLM categories');
  }
  details.slice(1).forEach((r, i) => {
    const key = keys[i];
    if (r[1] !== labels[i] || (!key && r.slice(2).join() !== '-,-,-')) throw new Error('Changed NLM details');
    if (!key) return;
    if (key.endsWith('Accuracy')) m[key] = fraction(r[3]);
    else measure(m, key, r.slice(2));
  });
  rows.push(first);
}

async function kaiser(rows: Row[]) {
  const url = pmc('4977226');
  const body = await fetchText(url);
  const totals = pmcTable(body, 'T2', 5, 5);
  const perTag = pmcTable(body, 'T3', 16, 6);
  if (totals[0].join() !== 'Run,System/Configuration,Precision,Recall,F1' ||
      totals[2][1] !== 'Sequence-labeling-based (not submitted)' || perTag[0].join() !== 'Tag,Records,Run,Precision,Recall,F1') {
    throw new Error('Changed Kaiser risk factor study');
  }
  const best = team(rows, 'Kaiser');
  ['General + Smoking status classifier', 'Merged, with precedence', 'Merged, set-union'].forEach((system, i) => {
    const [id, method, ...scores] = totals[[1, 3, 4][i]];
    const setting = 'Run ' + id + ', ' + method;
    if (id !== String(i + 1) || method !== system) throw new Error('Kaiser configuration changed');
    const row = i === 2 ? best : run(best, setting, url + '#T2', scores);
    if (row === best) {
      checkMicro(best, scores);
      best.setting = setting + ', ' + best.setting;
    } else rows.push(row);
    const tags = perTag.slice(1).filter(r => r[2].split(', ').includes(id));
    order(tags, ['CAD', 'DIABETES', 'HYPERLIPIDEMIA', 'HYPERTENSION', 'OBESE', 'MEDICATION', 'SMOKER', 'FAMILY_HIST']);
    tags.forEach((r, j) => {
      const key = factorKeys[[4, 7, 0, 3, 1, 2, 6, 5][j]];
      row.metrics![key + 'Records'] = count(r[1]);
      measure(row.metrics!, key, r.slice(3));
    });
  });
}

async function contextAware(rows: Row[]) {
  const url = pmc('4977838');
  const body = await fetchText(url);
  const systems = pmcTable(body, 'T4', 4, 6);
  if (systems[0].join() !== ',Baseline,NTTMUNSW Run 1 (Rank 7),NTTMUNSW Run 2,Mean,Median' ||
      !text(body).includes('cTAKES) v3.1.1 with UMLS 2014AA')) throw new Error('Unknown context-aware systems');
  order(systems.slice(1), ['Micro P', 'Micro R', 'Micro F']);
  const micro = (i: number) => systems.slice(1).map(r => r[i]);
  const best = team(rows, 'TMUNSW');
  checkMicro(best, micro(2));
  best.setting = 'Run 1, dictionary mentions, learned medication recognizer and context-aware timing';
  rows.push(run(best, 'Run 2, learned mention and medication recognizers and context-aware timing', url + '#T4', micro(3)));

  const hdrf = pmc('4561944');
  const xml = await fetchText('https://www.ebi.ac.uk/europepmc/webservices/rest/PMC4561944/fullTextXML');
  if (!text(xml).includes('test set had 514 records') || !text(xml).includes('Performance of HDRFSystem on test set')) {
    throw new Error('Unknown HDRFSystem test');
  }
  function table(id: string, size: number) {
    const [groups, labels, ...data] = jatsTable(xml, id, size, 7);
    if (groups[1] !== 'Macroaveraged' || groups[4] !== 'Microaveraged' ||
        labels.join() !== 'Risk factor,Precision,Recall,F -score,Precision,Recall,F -score') throw new Error('Unknown HDRFSystem fields');
    return data;
  }
  for (const baseline of [true, false]) {
    const tab = baseline ? 'tab5' : 'tab6';
    const categories = table(tab, 12);
    order(categories, ['CAD', 'Diabetes', 'Family history', 'Hyperlipidemia', 'Hypertension', 'Medication', 'Obesity', 'Smoking history', '', 'Overall']);
    const model = baseline ? best : { model: 'HDRFSystem (i2b2 2014)', submitter: 'Jonnagaddala et al.' };
    const row = run(model, baseline ? 'cTAKES 3.1.1, UMLS 2014AA and naïve Bayes' : 'Hybrid rules and machine learning',
      hdrf + '#' + tab, categories[9].slice(4));
    const m = row.metrics!;
    addMacro(m, categories[9].slice(1, 4));
    function split(key: string, r: string[]) {
      addMacro(m, r.slice(1, 4), key);
      measure(m, key, r.slice(4));
    }
    categories.slice(0, 8).forEach((r, i) => split(factorKeys[[4, 7, 5, 0, 3, 2, 1, 6][i]], r));
    if (baseline) {
      // The HDRFSystem paper cites the shared cTAKES comparator. Count it once.
      checkMicro(row, micro(1));
    } else {
      const byIndicator = table('tab3', 54);
      const fields: [string, string[], string[]][] = [
        ['CAD', ['Mention', 'Event', 'Test result', 'Symptom'], ['indicator4_1', 'indicator4_0', 'indicator4_3', 'indicator4_2']],
        ['Diabetes', ['Mention', 'High A1c', 'High glucose'], ['indicator7_2', 'indicator7_0', 'indicator7_1']],
        ['Family history', ['Present', 'Not present'], ['indicator5_1', 'indicator5_0']],
        ['Hyperlipidemia', ['Mention', 'High cholesterol', 'High LDL'], ['indicator0_2', 'indicator0_0', 'indicator0_1']],
        ['Hypertension', ['Mention', 'High blood pressure'], ['indicator3_1', 'indicator3_0']],
        ['Medication', medicines, medicines.map((_, i) => 'med' + i)],
        ['Obesity', ['Mention', 'BMI', 'Waist circumference'], ['indicator1_1', 'indicator1_0', 'waist']],
        ['Smoking history', ['Current', 'Past', 'Ever', 'Never', 'Unknown'], [0, 3, 1, 2, 4].map(j => 'indicator6_' + j)],
      ];
      let at = 0;
      for (const [label, names, keys] of fields) {
        order(byIndicator.slice(at, at + 1 + names.length), [label, ...names]);
        at++;
        keys.forEach(key => split(key, byIndicator[at++]));
      }
      const byTime = table('tab4', 30);
      timeGroups.forEach((group, i) => {
        order(byTime.slice(i * 4, i * 4 + 4), [group, ...times]);
        times.forEach((_, j) => split('time' + i + '_' + j, byTime[i * 4 + j + 1]));
      });
    }
    rows.push(row);
  }
}

async function urbain(rows: Row[]) {
  const url = pmc('4984540');
  const body = await fetchText(url);
  if (!text(body).includes('augmented by our SemSim distributional semantic model')) throw new Error('Unknown Urbain system');
  for (const [i, id] of ['T10', 'T11'].entries()) {
    // PMC's IDs T10 and T11 correspond to printed Tables 11 and 12.
    const [head, ...data] = pmcTable(body, id, 4, 4);
    if (head.join() !== '(514),Measure,Macro,Micro (Primary)' || data.map(r => r[1]).join() !== 'Precision,Recall,F1') {
      throw new Error('Unknown SemSim result');
    }
    const row = run({ model: 'Urbain (i2b2 2014)', submitter: 'Jay Urbain' },
      i ? 'Revised system with SemSim' : 'Official submission', url + '#' + id, data.map(r => r[3]));
    addMacro(row.metrics!, data.map(r => r[2]));
    rows.push(row);
  }
}

async function factorReports(rows: Row[]) {
  const harbin = team(rows, 'Harbin-Grad');
  const t = pmcTable(await fetchText(pmc('4980128')), 'T4', 11, 7);
  if (t[0].join() !== 'Category,Macro,Macro,Macro,Micro,Micro,Micro' || t[1].join() !== 'Category,P,R,F1,P,R,F1') {
    throw new Error('Changed Harbin study');
  }
  order(t.slice(2), ['Diabetes', 'CAD', 'Hyperlipidemia', 'Hypertension', 'Obesity status', 'Family history', 'Smoking status', 'Medication', 'All']);
  checkMicro(harbin, t[10].slice(4));
  addMacro(harbin.metrics!, t[10].slice(1, 4));
  [7, 4, 0, 3, 1, 5, 6, 2].forEach((index, i) => {
    addMacro(harbin.metrics!, t[i + 2].slice(1, 4), factorKeys[index]);
    measure(harbin.metrics!, factorKeys[index], t[i + 2].slice(4));
  });

  const ohio = team(rows, 'Ohio');
  // PMC sets the Tag header to span three rows, but there are only two header rows.
  const report = await fetchText(pmc('4973866'));
  const test = pmcTable(report.replace(/(<th\b[^>]*\browspan=")3("[^>]*>Tag<\/th>)/g, (_, start, end) => start + '2' + end), 'T2', 11, 7);
  if (test[0][4] !== 'Testing Data' || test[1].slice(4).join() !== 'Precision,Recall,F-Score') throw new Error('Unknown Ohio test data');
  order(test.slice(2), ['FAMILY_HIST', 'HYPERTENSION', 'HYPERLIPIDEMIA', 'MEDICATION', 'DIABETES', 'OBESE', 'SMOKER', 'CAD', 'Overall']);
  checkMicro(ohio, test[10].slice(4), pct);
  [5, 3, 0, 2, 7, 1, 6, 4].forEach((index, i) => measure(ohio.metrics!, factorKeys[index], test[i + 2].slice(4), pct));

  const manchester = team(rows, 'UNIMAN');
  const body = await fetchText(pmc('4974302'));
  const summary = pmcTable(body, 'T5', 5, 4);
  const classes = pmcTable(body, 'T6', 11, 5);
  if (summary[4][0] !== 'Evaluation set (514 notes)' || summary[4].slice(1).join() !== classes[10].slice(2).join() ||
      classes[0].join() !== 'class,frequency,Micro,Micro,Micro' || classes[1].join() !== 'class,frequency,precision,recall,F-score') {
    throw new Error('Changed Manchester frequency table');
  }
  order(classes.slice(2), ['Obesity', 'Diabetes', 'CAD', 'Hypertension', 'Hyperlipidemia', 'Family history', 'Smoker', 'Medication', 'Overall (run 1)']);
  checkMicro(manchester, classes[10].slice(2), pct);
  manchester.setting = 'Run 1, ' + manchester.setting;
  manchester.metrics!.totalFrequency = count(classes[10][1]);
  [1, 7, 4, 3, 0, 5, 6, 2].forEach((index, i) => {
    const key = factorKeys[index];
    manchester.metrics![key + 'Frequency'] = count(classes[i + 2][1]);
    measure(manchester.metrics!, key, classes[i + 2].slice(2), pct);
  });
}

async function utah(rows: Row[]) {
  const row = team(rows, 'Utah');
  const [header, ...data] = pmcTable(await fetchText(pmc('4983192')), 'T2', 20, 5);
  if (header.join() !== ',Indicator,Precision,Recall,F 1 -measure' ||
      data.map(r => r[1]).join('|') !== 'mention|symptom|event|test|mention|A1C|glucose|mention|high cholesterol|high LDL|mention|high BP|mention|BMI|SMOKING|MEDICATION|FAM. HIST. of CAD|Macro-average|Micro-average') {
    throw new Error('Unknown Utah indicator report');
  }
  order(data, ['CAD', 'CAD', 'CAD', 'CAD', 'DIABETES', 'DIABETES', 'DIABETES', 'HYPERLIPIDEMIA', 'HYPERLIPIDEMIA',
    'HYPERLIPIDEMIA', 'HYPERTENSION', 'HYPERTENSION', 'OBESITY', 'OBESITY', 'SMOKING', 'MEDICATION', 'FAM. HIST. of CAD', 'Macro-average', 'Micro-average']);
  checkMicro(row, data[18].slice(2));
  addMacro(row.metrics!, data[17].slice(2));
  ['indicator4_1', 'indicator4_2', 'indicator4_0', 'indicator4_3', 'indicator7_2', 'indicator7_0', 'indicator7_1', 'indicator0_2',
    'indicator0_0', 'indicator0_1', 'indicator3_1', 'indicator3_0', 'indicator1_1', 'indicator1_0', 'factor6', 'factor2', 'factor5']
    .forEach((key, i) => measure(row.metrics!, key, data[i].slice(2)));
}

async function nottingham(rows: Row[]) {
  const row = team(rows, 'Nottingham');
  const m = row.metrics!;
  const body = await fetchText(pmc('4989091'));
  const factors = pmcTable(body, 'T5', 10, 7);
  const breakdown = pmcTable(body, 'T6', 39, 8);
  const types = pmcTable(body, 'T7', 4, 7);
  const cols = '#Expected,#Predicted,#Correct,Precision,Recall,F-measure';
  if (!text(body).includes('ranked the fifth place') || factors[0].join() !== 'Risk Factor,' + cols ||
      breakdown[0].join() !== 'Risk Factor,Indicator,' + cols || types[0].join() !== 'Evidence Type,' + cols) {
    throw new Error('Changed Nottingham risk factor tables');
  }
  // The authors truncate most F1 values to three places. Keep the organizers' four-place values.
  checkMicro(row, factors[9].slice(4), fraction, 0.001);
  function details(key: string, data: string[]) {
    counts.forEach((suffix, index) => { m[key + suffix] = count(data[index]); });
    if (key !== 'total') measure(m, key, data.slice(3), fraction, 0.001);
  }
  order(factors.slice(1), ['CAD', 'DIABETES', 'OBESE', 'HYPERLIPIDEMIA', 'HYPERTENSION', 'MEDICATION', 'SMOKER', 'FAMILY_HIST', 'Total']);
  [4, 7, 1, 0, 3, 2, 6, 5].forEach((index, i) => details(factorKeys[index], factors[i + 1].slice(1)));
  details('total', factors[9].slice(1));
  // The medication column splits 'calcium channel blocker' across rows and combines two
  // names at its end. Do not guess a mapping after the break. All medication totals remain.
  const category = ['HYPERLIMIDEMIA', 'OBESE', 'MEDICATION', 'HYPERTENSION', 'CAD', 'FAMILY_HIST', 'SMOKER', 'DIABETES'];
  const map: [number, number, number[], string[]][] = [
    [1, 4, [1, 0, 3, 2], ['mention', 'event', 'test', 'symptom']],
    [5, 7, [2, 0, 1], ['mention', 'AlC', 'glucose']],
    [8, 1, [1, 0], ['mention', 'BMI']],
    [10, 0, [2, 1, 0], ['mention', 'high LDL', 'high chol.']],
    [13, 3, [1, 0], ['mention', 'high bp']],
    [32, 6, [0, 1, 2, 3, 4], ['current', 'ever', 'never', 'past', 'unknown']],
    [37, 5, [0, 1], ['not present', 'present']],
  ];
  for (const [start, i, indexes, labels] of map) {
    indexes.forEach((index, j) => {
      const [name, label, ...data] = breakdown[start + j];
      if (name !== category[i] || label !== labels[j]) throw new Error('Changed Nottingham indicator ' + label);
      details('indicator' + i + '_' + index, data);
    });
  }
  ['med0', 'arb', 'med4', 'med5'].forEach((key, i) => {
    const [group, label, ...data] = breakdown[15 + i];
    if (group !== 'MEDICATION' || label !== ['ACE inhibitor', 'ARB', 'aspirin', 'beta blocker'][i]) throw new Error('Unknown Nottingham drug');
    details(key, data);
  });
  order(types.slice(1), evidence);
  types.slice(1).forEach((r, i) => details('evidence' + i, r.slice(1)));
}

export async function addHeartReports(rows: Row[]) {
  await nlm(rows);
  await kaiser(rows);
  await contextAware(rows);
  await urbain(rows);
  await factorReports(rows);
  await utah(rows);
  await nottingham(rows);
}
