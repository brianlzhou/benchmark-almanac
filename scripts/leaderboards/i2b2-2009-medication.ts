// The 2009 challenge scored complete medication entries on six fields.
// Preserve the organizers' Table 3 and each team's most precise scores for the same run.
// Do not substitute a gold-entity experiment or a drug-name extraction result.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fraction, pmcTable } from '../lib/boards/pub-clinical-tables.ts';
import { add, alternative, attributes, augment, paired, parts, percent, stats, type Metrics } from '../lib/boards/pub-medication.ts';

const article = (id: string) => 'https://pmc.ncbi.nlm.nih.gov/articles/PMC' + id + '/';
const feed = article('2995677');
const summit = 'https://faculty.washington.edu/fxia/mpapers/2010/summit2010-i2b2.pdf';
const board: Leaderboard = {
  benchmark: 'i2b2-2009-medication', static: 'paper', url: feed + '#tbl3', feed, parts, stats,
  terms: 'JAMIA published the organizer and team reports. PMC and the University of Washington host the other studies. The respective publication terms apply.',
  headline: 'Phrase-level horizontal F1 measures complete medication entries in 251 discharge summaries. Team reports add precision to the organizers’ top ten where available.',
  async fetch() {
    const [title, sections, labels, ...results] = pmcTable(await fetchText(feed), 'tbl3', 13, 11);
    const teams = ['USyd', 'Vanderbilt', 'Manchester', 'NLM', 'BME-Humboldt', 'OpenU', 'UParis', 'LIMSI', 'UofUtah', 'UWisconsinM'];
    if (title[2] !== 'Phrase-level horizontal evaluation' || sections[2] !== 'Overall' ||
        sections[5] !== 'Narrative' || sections[8] !== 'List' ||
        labels.slice(2).join('|') !== Array(3).fill('Precision|Recall|F-measure').join('|')) {
      throw new Error('Unexpected i2b2 2009 Table 3 headings');
    }
    const rows: LeaderboardRow[] = results.map(([rank, label, ...values], index) => {
      const team = /^(.+?) \(([YN]),([YN])\)$/.exec(label);
      if (!team || Number(rank) !== index + 1 || team[1] !== teams[index]) throw new Error('Unknown i2b2 2009 submission ' + label);
      const [precision, recall, score, narrativePrecision, narrativeRecall, narrative, listPrecision, listRecall, list] = values.map(fraction);
      return {
        model: team[1] + ' (i2b2 2009)', submitter: team[1],
        setting: 'External resources ' + (team[2] === 'Y' ? 'yes' : 'no') + ', medical experts ' + (team[3] === 'Y' ? 'yes' : 'no'),
        score, metrics: { precision, recall, narrativePrecision, narrativeRecall, narrative, listPrecision, listRecall, list },
      };
    });
    rows[3].setting += ', MetaMap for reasons';
    rows[6].setting += ', Ogmios';
    rows[9].setting += ', Lancet, CRF and rules, AdaBoost and SVM';

    const syd = article('2995676');
    const vanderbilt = article('2995674');
    const au = await fetchText(syd);
    const vu = await fetchText(vanderbilt);
    if (!text(au).includes('achieved best submitted performance') || !text(vu).includes('ranked second out of 20')) {
      throw new Error('Changed i2b2 top two results');
    }
    augment(rows[0], paired(pmcTable(au, 'tbl1', 16, 9), 'Sydney'), syd + '#tbl1', 'CRF, SVM and rules');
    augment(rows[1], paired(pmcTable(vu, 'tbl1', 16, 9), 'Vanderbilt'), vanderbilt + '#tbl1', 'MedEx and SecTag');

    const manchester = article('2995671');
    const man = await fetchText(manchester);
    const runs = pmcTable(man, 'tbl1', 9, 10);
    if (runs[0].filter((_, i) => i % 3 === 1).join() !== 'Run 1,Run 2,Run 3' ||
        runs[1].slice(1).join() !== 'P,R,F,P,R,F,P,R,F' || runs.slice(2).map(r => r[0]).join() !== 'm,do,mo,f,du,r,X' ||
        !text(man).includes('best results were achieved in run 2') || !text(man).includes('our system was ranked third')) {
      throw new Error('Manchester medication entries changed');
    }
    const methods = ['All reason rules', 'Without single medication rule', 'Without single medication or semantic rules'];
    for (let i = 0; i < 3; i++) {
      const m: Metrics = {};
      runs.slice(2).forEach((r, j) => add(m, j === 6 ? -1 : j, r.slice(1 + i * 3, 4 + i * 3).map(percent)));
      const label = 'Run ' + (i + 1) + ', ' + methods[i];
      if (i === 1) augment(rows[2], m, manchester + '#tbl1', label);
      else rows.push(alternative(rows[2], m, manchester + '#tbl1', label));
    }

    const bme = article('2995683');
    const budapest = await fetchText(bme);
    const entries = pmcTable(budapest, 'tbl2', 16, 9);
    const submitted = pmcTable(budapest, 'tbl3', 11, 8);
    if (entries[0][3] !== 'Inexact' || entries[0][6] !== 'Exact' || entries[1].slice(3).join() !== 'P,R,F 1,P,R,F 1' ||
        entries[2][0] !== 'Rule-based NEI' || entries.slice(2, 9).map(r => r[1]).join() !== [...attributes, 'Overall'].join() ||
        submitted[2][0] !== 'Rule based (challenge submission)' || entries[8].slice(-6).join() !== submitted[2].slice(-6).join()) {
      throw new Error('Changed BME-Humboldt official evaluation');
    }
    // The revised 1249rb system trained on pseudo-labels from all notes. Its tables disagree.
    const rule: Metrics = {};
    entries.slice(2, 9).forEach((r, i) => {
      add(rule, i === 6 ? -1 : i, r.slice(6).map(fraction));
      add(rule, i === 6 ? -1 : i, r.slice(3, 6).map(fraction), false, true);
    });
    augment(rows[4], rule, bme + '#tbl2', 'Rule-based NEI');

    const open = article('2995675');
    const ou = await fetchText(open);
    const openRuns = pmcTable(ou, 'tbl4', 16, 7);
    if (!text(ou).includes('exact matching (run 2)') || !text(ou).includes('Open University')) throw new Error('Changed OpenU submission');
    augment(rows[5], paired(openRuns, 'OpenU', true), open + '#tbl4', 'Run 2, Genia Tagger and token-based rules');
    rows.push(alternative(rows[5], paired(openRuns, 'OpenU'), open + '#tbl4', 'Run 1, Genia Tagger and token-based rules'));

    const limsi = article('2995678');
    const paris = await fetchText(limsi);
    const challenge = pmcTable(paris, 'tbl3', 8, 4);
    const revised = pmcTable(paris, 'tbl5', 8, 7);
    if (challenge[0].join() !== ',Precision (%),Recall (%),F-measure (%)' ||
        revised[0].filter((_, i) => i === 0 || i % 2).join() !== challenge[0].join() ||
        challenge.slice(1).map(r => r[0]).join() !== 'Horizontal level,Medications,Dosages,Modes,Frequencies,Durations,Reasons' ||
        !text(paris).includes('original system ranked 8th') || !text(paris).includes('final improved system')) {
      throw new Error('Changed LIMSI final results');
    }
    const original: Metrics = {};
    const final: Metrics = {};
    for (let i = 1; i < challenge.length; i++) {
      const initial = challenge[i].slice(1).map(percent);
      const end = revised[i].filter((_, col) => col % 2).map(percent);
      if (challenge[i][0] !== revised[i][0] || end.some((v, j) =>
        Math.abs(v - initial[j] - percent(revised[i][2 * j + 2].replace(/^\+/, ''))) > 1e-8)) throw new Error('LIMSI gain mismatch');
      add(original, i - 2, initial);
      add(final, i - 2, end);
      ['Precision', 'Recall', 'F1'].forEach((name, j) => {
        final['limsi' + (i - 1) + name] = percent(revised[i][2 * j + 2].replace(/^\+/, ''));
      });
    }
    augment(rows[7], original, limsi + '#tbl3', 'Original lexicon and rules');
    rows.push(alternative(rows[7], final, limsi + '#tbl5', 'Revised lexicon and rules, configurations evaluated on the same test set'));

    const utah = article('2995680');
    const textractor = await fetchText(utah);
    const times = text(textractor).match(/Version 1 gave the best results.{0,240}an average of (\d+) s per document/);
    const pairs = pmcTable(textractor, 'tbl2', 9, 7);
    if (!times || pairs[0][1] !== 'Exact match' || pairs[0][4] !== 'Inexact match' ||
        pairs[1].slice(1).join() !== 'Recall,Precision,F 1 -measure,Recall,Precision,F 1 -measure' ||
        pairs.slice(2).map(r => r[0]).join() !== 'Medication,Dose,Route,Frequency,Duration,Reason,Overall') {
      throw new Error('Changed Textractor v1 results');
    }
    const tex: Metrics = { secondsPerNote: Number(times[1]) };
    pairs.slice(2).forEach((r, i) => {
      const j = i === 6 ? -1 : i;
      add(tex, j, [r[2], r[1], r[3]].map(fraction));
      add(tex, j, [r[5], r[4], r[6]].map(fraction), false, true);
    });
    augment(rows[8], tex, utah + '#tbl2', 'Textractor version 1, all 15 UMLS semantic types');

    const fable = article('6371278');
    const tao = await fetchText(fable);
    const scores = pmcTable(tao, 't6-2975308', 6, 8);
    const thresholds = pmcTable(tao, 't4-2975308', 2, 6);
    if (scores[0].join() !== ['Approach', ...attributes, 'Entry'].join() || thresholds[0].join() !== attributes.join() ||
        scores.slice(2).map(r => r[0]).join() !== 'Supervised,0.95 threshold,0.90 threshold,Conditional' ||
        !text(tao).includes('horizontal phrase-level F1-measure') || !text(tao).includes('251 records annotated') ||
        !text(tao).includes('There is no overlap between the Sydney and the i2b2 sets')) throw new Error('Changed FABLE benchmark');
    // The Patrick comparison row differs from the original submission. Avoid duplicating it.
    for (const [label, ...values] of scores.slice(2)) {
      const metrics: Metrics = {};
      attributes.forEach((_, i) => {
        metrics['entity' + i + 'F1'] = fraction(values[i]);
        if (label !== 'Supervised') metrics['threshold' + i] = fraction(label === 'Conditional' ? thresholds[1][i] : label.split(' ')[0]);
      });
      rows.push({ model: 'FABLE (i2b2 2009)', submitter: 'Tao et al.', setting: label === 'Supervised' ?
        'Supervised CRF' : 'Semi-supervised CRF, ' + (label === 'Conditional' ? 'conditional thresholds' : label),
      score: fraction(values[6]), link: fable + '#t6-2975308', metrics });
    }

    // Halgrim et al. identify the context features cumulatively. Only the final
    // system uses all three groups. The co-organizers did not submit it for ranking.
    const uw = await pdfText(summit);
    const full = /Exact\s+\d+\.\d\s+\d+\.\d\s+(\d+\.\d)\s*\n[^\n]*Inexact\s+\d+\.\d\s+\d+\.\d\s+(\d+\.\d)/.exec(uw);
    if (!full || !uw.includes('Statistical Extraction of Medication Information from Clinical Records') ||
        !uw.includes('(1)+(2)+(3)') || !uw.includes('evaluated it on the challenge test set') ||
        !uw.includes('Table 1 shows exact and inexact horizontal sys-')) throw new Error('Changed University of Washington results');
    const cascade = article('3194174');
    const halgrim = await fetchText(cascade);
    const finalTest = pmcTable(halgrim, 'T6', 9, 5);
    if (finalTest[0].slice(1).join() !== 'Field,Precision,Recall,F-score' ||
        finalTest.slice(1).map(r => r[1]).join() !== 'N/A,Name,Dosage,Frequency,Mode,Duration,Reason,All fields' ||
        finalTest[1][0] !== 'Horizontal' || full[1] !== finalTest[1][4] ||
        !text(halgrim).includes('using all features in sets F1-F4b') || !text(halgrim).includes('251 more summaries') ||
        !text(halgrim).includes('Horizontal metrics measure performance at the entry level')) {
      throw new Error('The Halgrim full-feature results disagree');
    }
    const [precision, recall, score] = finalTest[1].slice(2).map(percent);
    const [allFieldsPrecision, allFieldsRecall, allFieldsF1] = finalTest[8].slice(2).map(percent);
    const metrics: Metrics = { precision, recall, inexactF1: percent(full[2]), allFieldsPrecision, allFieldsRecall, allFieldsF1 };
    [0, 1, 3, 2, 4, 5].forEach((field, i) => add(metrics, field, finalTest[i + 2].slice(2).map(percent)));
    rows.push({ model: 'Halgrim et al. (i2b2 2009)', submitter: 'Halgrim et al.', link: cascade + '#T6',
      setting: 'Co-organizer study, maximum entropy cascade with all features F1–F4b, trained on 145 Sydney annotations',
      score, metrics });
    // Hamon and Grabar print two decimal places. The organizers supply three.
    const ogmios = article('2995681');
    const french = await fetchText(ogmios);
    const hamon = pmcTable(french, 'tbl2', 9, 7);
    if (!text(french).includes('251 documents from ground truth') || !text(french).includes('ranked 7th out of 20') ||
        hamon[0][1] !== 'Exact match' || hamon[0][4] !== 'Inexact match' || hamon[1].join() !== ',F,P,R,F,P,R' ||
        hamon.slice(2).map(r => r[0]).join() !== 'm,do,f,mo,du,r,Global') throw new Error('Changed Ogmios test set');
    const frenchMetrics: Metrics = {};
    [0, 1, 3, 2, 4, 5, -1].forEach((field, i) => {
      const [f, p, r, tokenF, tokenP, tokenR] = hamon[i + 2].slice(1).map(fraction);
      if (field === -1) {
        const org = rows[6];
        if (f !== org.score || Math.round(org.metrics!.precision * 100) !== p * 100 ||
            Math.round(org.metrics!.recall * 100) !== r * 100) throw new Error('Ogmios organizer mismatch');
        Object.assign(frenchMetrics, { teamPrecision: p, teamRecall: r });
      } else add(frenchMetrics, field, [p, r, f]);
      add(frenchMetrics, field, [tokenP, tokenR, tokenF], false, true);
    });
    rows[6].metrics = { ...rows[6].metrics, ...frenchMetrics };
    rows[6].link = ogmios + '#tbl2';

    const wisconsin = article('2995682');
    const comparison = await fetchText(wisconsin);
    const report = text(comparison);
    const systems = pmcTable(comparison, 'tbl3', 15, 6);
    const pr = /precision from ([\d.]+)% to ([\d.]+)% and the recall from ([\d.]+)% to ([\d.]+)% \(horizontal system/.exec(report);
    const hybrid = /yielding a (\d+)% F1 score \((\d+)% precision and (\d+)% recall\)/.exec(report);
    const token = /([\d.]+)% in inexact matching .{0,50}The corresponding F1 values were ([\d.]+)% and ([\d.]+)%/.exec(report);
    const list = /For list, Lancet achieved the highest precision of ([\d.]+)%, with an F1 of ([\d.]+)%/.exec(report);
    if (!pr || !hybrid || !token || !list || !report.includes('Lancet was the only system of the three that competed') ||
        !report.includes('Caused by programming bug') || systems[0].join() !== 'Two levels,Granularity,Tags,jMerki,Lancet *,Hybrid *') {
      throw new Error('Changed Wisconsin medication systems');
    }
    const link = wisconsin + '#tbl3';
    const baseline: Metrics = { precision: percent(pr[1]), recall: percent(pr[3]) };
    const lancet: Metrics = { inexactPrecision: percent(token[1]), inexactF1: percent(token[3]), teamListF1: percent(list[2]) };
    const combined: Metrics = { precision: percent(hybrid[2]), recall: percent(hybrid[3]) };
    systems.slice(1).forEach(([scope, level, name, ...cells], i) => {
      const field = Math.floor(i / 2) - 1;
      const patient = i % 2 === 1;
      if (scope !== (field < 0 ? 'Horizontal' : 'Vertical') || level !== (patient ? 'Patient' : 'System') ||
          name !== (field === -1 ? 'Medication event' : field === 0 ? 'Medication name' : attributes[field])) {
        throw new Error('Changed Wisconsin medication fields');
      }
      cells.forEach((value, col) => {
        const bug = field === 5 && col === 0;
        if (bug ? value !== '0 †' : !/^\d{1,2}(?:\.\d)?%$/.test(value)) throw new Error('Invalid medication F1');
        add([baseline, lancet, combined][col], field, [bug ? 0 : percent(value.slice(0, -1))], patient);
      });
    });
    const official = rows[9];
    const { f1, ...details } = lancet;
    if (official.score !== f1 || f1 !== percent(token[2]) || combined.f1 !== percent(hybrid[1]) ||
        official.metrics!.precision !== percent(pr[2]) || official.metrics!.recall !== percent(pr[4]) ||
        official.metrics!.listPrecision !== percent(list[1])) throw new Error('Wisconsin exact scores disagree');
    official.metrics = { ...official.metrics, ...details };
    official.link = link;
    rows.push(alternative(official, baseline, link, 'jMerki, rule-based baseline with a reported bug in reason extraction'));
    rows.push(alternative(official, combined, link, 'Post-challenge hybrid of Lancet and jMerki'));
    return checked(rows, 21);
  },
};
export default board;
