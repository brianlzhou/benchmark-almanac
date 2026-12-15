// All 23 smoking-status runs in Table 4, with category results and agreement joined by group and run ID.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { text } from '../lib/html.ts';
import { jatsTable } from '../lib/boards/pub-jats.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fraction, pmcTable } from '../lib/boards/pub-clinical-tables.ts';

const feed = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2274873/';
const categories = {
  unknown: 'Unknown', nonSmoker: 'Non-Smoker', pastSmoker: 'Past Smoker', smoker: 'Smoker', currentSmoker: 'Current Smoker',
};
const palmerLabels = ['Never', 'Ever', 'Former', 'Current', 'Smoker', 'Unknown'];
const palmerKeys = ['nonSmoker', 'ever', 'pastSmoker', 'currentSmoker', 'smoker', 'unknown'];
const board: Leaderboard = {
  benchmark: 'i2b2-2006-smoking', static: 'paper', url: feed + '#tbl4', feed,
  terms: 'The American Medical Informatics Association holds the article copyright. PMC usage terms apply.',
  headline: 'The organizers ranked 23 runs by micro F1 across five smoking categories. Palmer et al. also tested two systems on the 104 records.',
  parts: categories,
  stats: {
    microPrecision: { name: 'Micro precision', unit: 'score', better: 'higher' },
    microRecall: { name: 'Micro recall', unit: 'score', better: 'higher' },
    macroPrecision: { name: 'Macro precision', unit: 'score', better: 'higher' },
    macroRecall: { name: 'Macro recall', unit: 'score', better: 'higher' },
    macroF1: { name: 'Macro F1', unit: 'score', better: 'higher' },
    organizerF1: { name: 'Micro F1 in the organizer table', unit: 'score', better: 'higher' },
    organizerMacro: { name: 'Macro F1 in the organizer table', unit: 'score', better: 'higher' },
    ...Object.fromEntries(palmerKeys.flatMap((key, i) => [
      [key + 'Sensitivity', { name: palmerLabels[i] + ' sensitivity', unit: '%', better: 'higher' }],
      [key + 'Specificity', { name: palmerLabels[i] + ' specificity', unit: '%', better: 'higher' }],
      [key + 'Notes', { name: palmerLabels[i] + ' records', unit: 'count' }],
    ])),
    kappa: { name: 'Kappa against ground truth', unit: 'score', better: 'higher' },
    ...Object.fromEntries(Object.entries(categories).flatMap(([key, label]) =>
      ['Precision', 'Recall'].map(stat => [key + stat, { name: label + ' ' + stat.toLowerCase(), unit: 'score', better: 'higher' }]))),
  },
  async fetch() {
    const body = await fetchText(feed);
    const [averages, columns, ...runs] = pmcTable(body, 'tbl4', 25, 7);
    const [classes, fields, ...details] = pmcTable(body, 'tbl6', 25, 16);
    const [agreement, ...pairs] = pmcTable(body, 'tbl7', 24, 24);
    if (averages[1] !== 'Macroaveraged' || averages[4] !== 'Microaveraged' ||
        columns.slice(1).join('|') !== 'Precision|Recall|F-Measure|Precision|Recall|F-Measure' ||
        fields.slice(1).join('|') !== Array(5).fill('P|R|F').join('|') || agreement[1] !== 'Ground Truth' ||
        Object.values(categories).some((label, i) => classes[1 + i * 3] !== label)) {
      throw new Error('Changed i2b2 2006 table headings');
    }
    const rows: LeaderboardRow[] = runs.map(([run, ...values]) => {
      const group = /^([A-Za-z]+)_(\d+)$/.exec(run);
      const detail = details.find(r => r[0] === run);
      const pair = pairs.find(r => r[0] === run);
      if (!group || !detail || !pair) throw new Error('Missing i2b2 2006 run ' + run);
      const [macroPrecision, macroRecall, macroF1, microPrecision, microRecall, score] = values.map(fraction);
      const metrics: Record<string, number> = { macroPrecision, macroRecall, macroF1, microPrecision, microRecall, kappa: fraction(pair[1]) };
      Object.keys(categories).forEach((key, i) => {
        const [precision, recall, f1] = detail.slice(1 + 3 * i, 4 + 3 * i).map(fraction);
        metrics[key + 'Precision'] = precision;
        metrics[key + 'Recall'] = recall;
        metrics[key] = f1;
      });
      return { model: group[1] + ' (i2b2 2006)', submitter: group[1], setting: 'Run ' + group[2], score, metrics };
    });
    const cohen = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2274879/';
    const published = pmcTable(await fetchText(cohen), 'tbl2', 14, 9);
    if (published[0].join() !== 'System,Hot-spot,Tokenization,Zero Vector Filtering,SVM Weighting,ECOC,Post-processing Rules,Micro-F1,Macro-F1' ||
        published[4][0] !== 'A (not submitted)') throw new Error('Changed Cohen five-way comparison');
    function morePrecise(original: number, value: string): number {
      const precise = fraction(value);
      if (Math.round(precise * 100) !== Math.round(original * 100)) throw new Error('Smoking challenge scores disagree');
      return precise;
    }
    for (const [i, r] of published.slice(1, 4).entries()) {
      const row = rows.find(x => x.submitter === 'Cohen' && x.setting === 'Run ' + (i + 1));
      if (!row || r[0] !== 'Run' + (i + 1) || r.slice(1, 4).join() !== 'Yes,Lucene,Yes' || r[5] !== 'Yes' ||
          ![r[4], r[6]].every(v => v === 'Yes' || v === 'No')) throw new Error('Changed Cohen run');
      const m = row.metrics!;
      m.organizerF1 = row.score;
      m.organizerMacro = m.macroF1;
      row.score = morePrecise(row.score, r[7]);
      m.macroF1 = morePrecise(m.macroF1, r[8]);
      row.setting += ', Lucene hot spots, zero vector filtering and ECOC, SVM weighting ' + r[4] + ', postprocessing ' + r[6];
      row.link = cohen + '#tbl2';
    }

    const alm = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2274871/';
    const life = await fetchText(alm);
    const official = pmcTable(life, 'tbl2', 6, 4);
    const original = /The weighted F-measure for our system was (0\.\d+)/.exec(text(life));
    const sheffer = rows.find(x => x.submitter === 'Sheffer' && x.setting === 'Run 1');
    if (!sheffer || !original || official[0].join() !== ',Precision,Recall,F-Meas' || !text(body).includes('LifeCode')) {
      throw new Error('Missing A-Life Medical challenge result');
    }
    const m = sheffer.metrics!;
    m.organizerF1 = sheffer.score;
    sheffer.score = morePrecise(sheffer.score, original[1]);
    sheffer.setting += ', LifeCode, original i2b2 judgments';
    sheffer.link = alm + '#tbl2';
    // Table 4 in the team report uses altered test annotations. Use only Table 2.
    Object.entries(categories).forEach(([key, name], i) => {
      const r = official[i + 1];
      if (r[0] !== name.replace(' ', '-')) throw new Error('A-Life Medical category changed');
      ['Precision', 'Recall', ''].forEach((s, j) => { m[key + s] = morePrecise(m[key + s], r[j + 1]); });
    });

    const registry = 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC6657102/fullTextXML';
    const study = await fetchText(registry);
    const data = jatsTable(study, 'Tab1', 9, 9);
    const tests = jatsTable(study, 'Tab2', 27, 7);
    if (data[0][2] !== 'i2b2' || data[2][2] !== 'Test n = 104' || tests[0][1] !== 'i2b2 trained and tested' ||
        tests[18][1] !== 'Local record trained, i2b2 record tested' || !text(study).includes('linear kernel and balanced weighting')) {
      throw new Error('Changed Palmer smoking status study');
    }
    for (const offset of [0, 18]) {
      const f = /^Micro F1: (0\.\d+)$/.exec(tests[offset + 1][1]);
      if (!f || tests[offset + 2].slice(1).join() !== 'Precision,Recall,F1-Score,N notes,Sensitivity,Specificity') {
        throw new Error('Changed Palmer micro F1');
      }
      const metrics: Record<string, number> = {};
      let count = 0;
      for (const [i, key] of palmerKeys.entries()) {
        const [label, p, r, f1, n, sensitivity, specificity] = tests[offset + 3 + i];
        if (label !== palmerLabels[i] || data[3 + i][0] !== label || n !== data[3 + i][2] ||
            ![sensitivity, specificity].every(v => /^(?:\d{1,2}|100)%$/.test(v))) throw new Error('Changed Palmer category');
        // Ever combines the three positive classes. It contributes no extra records to the test.
        if (key !== 'ever') {
          metrics[key] = fraction(f1);
          metrics[key + 'Precision'] = fraction(p);
          metrics[key + 'Recall'] = fraction(r);
          count += Number(n);
        }
        metrics[key + 'Notes'] = Number(n);
        metrics[key + 'Sensitivity'] = Number(sensitivity.slice(0, -1));
        metrics[key + 'Specificity'] = Number(specificity.slice(0, -1));
      }
      if (count !== 104) throw new Error('Incomplete i2b2 test population');
      rows.push({ model: 'Palmer et al. (i2b2 2006)', submitter: 'Palmer et al.', score: fraction(f[1]), metrics,
        setting: 'Balanced linear SVM, four hot spots and ±5 words, trained on ' + (offset ? 'local EHR records' : 'i2b2'),
        link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6657102/#Tab2' });
    }
    const amia = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2655942/';
    const late = await fetchText(amia);
    const macroTable = pmcTable(late, 't1-amia-0450-s2008', 5, 4);
    const microTable = pmcTable(late, 't2-amia-0450-s2008', 5, 4);
    if (macroTable[0][1] !== 'Macroaveraged' || microTable[0][1] !== 'Microaveraged' ||
        ![macroTable, microTable].every(t => t[1].join() === 'Run,Precision,Recall,F-measure') ||
        !text(late).includes('test data (n=104)') || !text(late).includes('evaluated with the i2b2 reporting script')) {
      throw new Error('Changed McCormick smoking classification study');
    }
    const variants = ['sentence-level MedLEE triples and BoosTexter', 'document-level semantic features', 'sentence-level lexical features'];
    ['MedLEE trained', 'Rule-based', 'Text trained'].forEach((name, i) => {
      const a = macroTable[i + 2];
      const b = microTable[i + 2];
      if (a[0] !== name || b[0] !== name) throw new Error('Changed smoking classifier ' + name);
      const [macroPrecision, macroRecall, macroF1] = a.slice(1).map(fraction);
      const [microPrecision, microRecall, score] = b.slice(1).map(fraction);
      rows.push({ model: 'McCormick et al. (i2b2 2006)', submitter: 'McCormick et al.', setting: name + ', ' + variants[i],
        score, metrics: { macroPrecision, macroRecall, macroF1, microPrecision, microRecall }, link: amia + '#t2-amia-0450-s2008' });
    });
    return checked(rows, 28);
  },
};
export default board;
