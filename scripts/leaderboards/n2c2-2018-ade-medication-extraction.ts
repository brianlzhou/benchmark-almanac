// Figure 4 prints the ten highest overall micro F1 values on its horizontal axis.
// Do not transfer the concept-only or relation-only scores to this pipeline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
import { jatsTable } from '../lib/boards/pub-jats.ts';
import { fraction, pmcTable } from '../lib/boards/pub-clinical-tables.ts';

const feed = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7489085/';
const nact = 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC6913215/fullTextXML';
const study = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6913215/#ocz101-T3';
const image = 'https://cdn.ncbi.nlm.nih.gov/pmc/blobs/3902/7489085/43da3aa3356b/ocz166f4.jpg';
const fingerprint = 'b3d6ca7d438f1aba73111af49eed5397ff6f56b81edbfd0cc7ae58bbe4d7dbd2';
const labels: [string, number][] = [
  ['UTH', 0.8905], ['UFL', 0.8778], ['NaCT', 0.8766], ['MSC', 0.8688], ['VA', 0.8655],
  ['IBM', 0.8598], ['UM', 0.8468], ['CCH', 0.8391], ['BCH', 0.8249], ['RA', 0.8037],
];
const pmc = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC';
const chen = pmc + '7489056/';
const kim = pmc + '7489099/';
const yang = pmc + '7489076/';
const wei = pmc + '6913210/';
const miller = pmc + '8140592/';
const dandala = pmc + '7382020/';
const types = ['Strength', 'Dosage', 'Duration', 'Frequency', 'Form', 'Route', 'Reason', 'ADE'];
const descriptions = types.map(label => 'Drug and ' + (label === 'ADE' ? 'adverse drug event' : label.toLowerCase()));

function relations(entries: string[][], convert = fraction): Record<string, number> {
  const metrics: Record<string, number> = {};
  entries.forEach(([label, p, r, f]) => {
    const i = types.indexOf(label);
    const key = 'relation' + i;
    if (i < 0 || key in metrics) throw new Error('Invalid relation label ' + label);
    metrics[key] = convert(f);
    metrics[key + 'Precision'] = convert(p);
    metrics[key + 'Recall'] = convert(r);
  });
  if (entries.length !== types.length) throw new Error('Incomplete end-to-end results');
  return metrics;
}

// Chen and Kim have identical rightmost columns, but only Kim uses percentages.
// Use Kim's Table 3 headers. The order in the prose would exceed the organizer's maximum recall.
function breakdown(t: string[][], start: number, percent: boolean) {
  const convert = percent ? (s: string) => {
    const value = s.replace(/ a$/, '');
    if (!/^\d\d?\.\d\d$/.test(value)) throw new Error('Invalid percentage in Kim Table 3');
    return fraction('0.' + value.replace('.', '').padStart(4, '0'));
  } : fraction;
  const micro = t.at(-2)!;
  const macro = t.at(-1)!;
  const id = percent ? 'Using predicted concepts (%)' : 'End to end b';
  if (t[0].slice(-3).some(x => x !== id) ||
      t[1].slice(-3).join() !== (percent ? 'Precision,Recall,F1 score' : 'Precision,Recall,F1') ||
      micro[0] !== (percent ? 'Overall (micro average)' : 'Overall (micro)') ||
      macro[0] !== (percent ? 'Overall (macro average)' : 'Overall (macro)')) throw new Error('Changed end-to-end columns');
  const [precision, recall, score] = micro.slice(-3).map(convert);
  const [macroPrecision, macroRecall, macroF1] = macro.slice(-3).map(convert);
  const categories = t.slice(start, -2).map(r => [r[0].replace(/ a$/, ''), ...r.slice(-3)]);
  return { score, metrics: { precision, recall, macroPrecision, macroRecall, macroF1, ...relations(categories, convert) } };
}

// Dandala et al. evaluated four joint models on the original 202 narratives. Table 4
// counts a relation only when the system predicts both entities and their relation.
// Repeated colspans in the precision columns would duplicate numbers in a rectangular grid.
const jointModels = ['Joint', 'Contextual-joint', 'Positional-joint', 'Knowledge-joint'];
const entityTypes = ['Drug', 'Strength', 'Form', 'Frequency', 'Route', 'Dosage', 'Duration', 'ADE', 'Reason'];
const jointMeasures = ['Precision', 'Recall', 'F1'];
const documents = ['Drug and reason', 'Drug and ADE'];
async function jointResults(): Promise<LeaderboardRow[]> {
  const body = await fetchText(dandala);
  const report = text(body);
  function table(id: string, height: number, label: string) {
    const section = body.split('id="' + id + '"')[1]?.split('</section>')[0];
    const all = section ? tables(section) : [];
    const data = all[0]?.map(r => r.map(c => c.text));
    if (all.length !== 1 || data.length !== height || data[0].join() !== [label, ...jointModels].join() ||
        data.slice(1).some(row => row.length !== 13) || data[1].slice(1).join() !==
        jointModels.flatMap(() => ['Precision', 'Recall', 'F 1 score']).join() ||
        data.at(-1)![0] !== 'Overall (micro)') throw new Error('Changed Dandala et al. ' + id);
    return data;
  }
  const entity = table('table3', 12, 'Entity type');
  const relation = table('table4', 11, 'Relation type');
  const doc = pmcTable(body, 'table6', 7, 13);
  const best = pmcTable(body, 'table7', 12, 9);
  if (!report.includes('303 and 202 narratives were released as train and test data sets') ||
      !report.includes('evaluation script released by the organizers of the n2c2 challenge') ||
      !report.includes('both entities in the relation are true-positives and the relation type matches') ||
      entityTypes.some((t, i) => entity[i + 2][0] !== (t === 'ADE' ? 'ADE a' : t)) ||
      doc[0][1] !== 'Drug−reason' || doc[0][7] !== 'Drug−ADE a' ||
      doc[1][4] !== 'Document level' || doc[1][10] !== 'Document level' ||
      doc[2].join() !== entity[1].join() || doc.slice(3).some((r, i) => r[0] !== jointModels[i].replace('Positional-', 'Position-')) ||
      best[1][8] !== 'Knowledge-joint' || best[11][8] !== relation[10][12]) throw new Error('Changed 2018 n2c2 comparison');
  return jointModels.map((name, i) => {
    const start = 1 + 3 * i;
    const triple = (r: string[]) => r.slice(start, start + 3);
    const [precision, recall, score] = triple(relation[10]).map(fraction);
    const categories = relation.slice(2, 10).map(r => {
      const type = r[0].replace(/^Drug−/, '').replace(/ a$/, '');
      return [type[0].toUpperCase() + type.slice(1), ...triple(r)];
    });
    const metrics: Record<string, number> = { precision, recall, ...relations(categories) };
    entity.slice(2).forEach((r, j) => {
      const key = j === entityTypes.length ? 'entityMicro' : 'entity' + j;
      triple(r).forEach((value, k) => { metrics[key + jointMeasures[k]] = fraction(value); });
    });
    // Table 6 counts unique pairs per document. Its instance-level comparison differs
    // from Table 4 by 0.001 in two cells. Preserve both versions as reported.
    for (const [j, offset] of [1, 7].entries()) {
      const row = doc[i + 3];
      for (const [k, field] of jointMeasures.entries()) {
        metrics['doc' + j + field] = fraction(row[offset + 3 + k]);
        const instance = fraction(row[offset + k]);
        const original = metrics['relation' + (6 + j) + (k === 2 ? '' : field)];
        if (Math.abs(instance - original) > 0.00101) throw new Error('Inconsistent Dandala et al. instance results');
        if (instance !== original) {
          if (!(i === 1 && j === 0 && k === 0 || i === 2 && j === 1 && k === 1)) throw new Error('Changed Table 6 comparison');
          metrics['instance' + j + field] = instance;
        }
      }
    }
    return { model: name + ' (Dandala et al., n2c2 2018)', submitter: 'Dandala et al., IBM Research',
      setting: 'Post-challenge, ' + ['BiLSTM-CRF', 'MIMIC-III ELMo', 'ELMo and position attention',
        'ELMo, position attention and knowledge embeddings'][i], score, metrics, link: dandala + '#table4' };
  });
}

const board: Leaderboard = {
  benchmark: 'n2c2-2018-ade-medication-extraction', static: 'paper', url: feed, feed,
  terms: 'JAMIA published the organizers’ report and team studies. ACL published the Miller et al. workshop paper. JMIR Medical Informatics published the Dandala et al. study. Article copyrights and PMC terms apply.',
  headline: 'Lenient micro F1 for end-to-end extraction from 202 raw notes. Figure 4 reports the top ten teams. Team papers also give results for Med Data Quest and other full pipelines.',
  parts: Object.fromEntries(descriptions.map((name, i) => ['relation' + i, { name, group: 'Relation type' }])),
  stats: {
    ...Object.fromEntries(descriptions.flatMap((name, i) => ['Recall', 'Precision'].map(k =>
      ['relation' + i + k, { name: name + ' ' + k.toLowerCase(), unit: 'score', better: 'higher' }]))),
    ...Object.fromEntries(['Strict micro', 'Lenient macro', 'Internal test'].flatMap((name, i) =>
      ['Precision', 'Recall', 'F1'].map(k => [['strict', 'macro', 'internal'][i] + k, {
        name: name + ' ' + (k === 'F1' ? k : k.toLowerCase()), unit: 'score', better: 'higher',
      }]))),
    ...Object.fromEntries([...entityTypes, 'Overall'].flatMap((name, i) => jointMeasures.map(k =>
      [(i === entityTypes.length ? 'entityMicro' : 'entity' + i) + k, {
        name: name + ' entity ' + (k === 'F1' ? k : k.toLowerCase()), unit: 'score', better: 'higher',
      }]))),
    ...Object.fromEntries(documents.flatMap((name, i) => jointMeasures.map(k =>
      ['doc' + i + k, { name: name + ' per document, ' + (k === 'F1' ? k : k.toLowerCase()), unit: 'score', better: 'higher' }]))),
    instance0Precision: { name: 'Drug and reason precision in Table 6', unit: 'score', better: 'higher',
      note: 'Dandala et al. give 0.675 for Contextual-joint in Table 6 and 0.676 in Table 4.' },
    instance1Recall: { name: 'Drug and ADE recall in Table 6', unit: 'score', better: 'higher',
      note: 'Dandala et al. give 0.376 for Positional-joint in Table 6 and 0.377 in Table 4.' },
    teamF1: { name: 'F1 in the team paper', unit: 'score', better: 'higher',
      note: 'NaCTeM reports 0.8765 for its submission. The organizers print 0.8766 in Figure 4.' },
    teamPrecision: { name: 'Submission precision in the team paper', unit: 'score', better: 'higher' },
    teamRecall: { name: 'Submission recall in the team paper', unit: 'score', better: 'higher' },
    precision: { name: 'Lenient micro precision', unit: 'score', better: 'higher' },
    recall: { name: 'Lenient micro recall', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const body = await fetchText(feed);
    const systems = tables(body).find(t => t[0]?.[1]?.text === 'End-to-end description');
    const summary = tables(body).find(t => t[0]?.[3]?.text === 'End-to-End');
    const hit = /A single team, UTH, achieved the highest results for all micro-averaged evaluation metrics, with the highest precision, recall, and F1 score being (0\.\d+), (0\.\d+), and (0\.\d+), respectively/.exec(text(body));
    if (!hit || !systems?.[1][0].text.includes('UTHealth/Dalian (UTH)') || !systems[1][1].text.startsWith('ADDRESS,') ||
        summary?.[1][0].text !== 'Maximum' || summary[1][3].text !== hit[3]) throw new Error('Missing UTH end-to-end result');
    const scores = await chartRows(image, fingerprint, labels.map(([model, score]) => ({ model, score })));
    if (systems.length !== 11 || fraction(hit[3]) !== scores[0].score || !body.includes('ocz166f4.jpg')) {
      throw new Error('End-to-end results disagree with Figure 4');
    }
    const paper = await fetchText(nact);
    const teamResults = jatsTable(paper, 'ocz101-T3', 7, 4);
    const [submission, improved] = teamResults.slice(-2);
    if (teamResults[0].join() !== 'Model,Precision,Recall,F1-score' || teamResults[4][1] !== 'End-to-end' ||
        submission[0] !== '* NER [recall] + Weighted [ensemble] + Inter [ensemble]' ||
        improved[0] !== 'NER [recall] + Intra [ensemble] + Inter [ensemble]' ||
        !text(paper).includes('The asterisk indicates our submitted models') ||
        !text(paper).includes('National Centre for Text Mining') || !text(paper).includes('ranked third in both relation') ||
        scores[2].model !== 'NaCT' || fraction(submission[3]) !== 0.8765) throw new Error('Changed NaCTeM test results');
    const rows: LeaderboardRow[] = scores.map(({ model, score }, i) => {
      const team = systems[i + 1][0].text.replace(/\s+\d+(?:\s*,\s*\d+)*$/, '');
      if (!team.endsWith('(' + model + ')')) throw new Error('Changed team order in Table 4');
      return { model: model + ' (n2c2 2018)', score, submitter: team,
        setting: systems[i + 1][1].text.replace(/XGBoost 55$/, 'XGBoost'),
        ...(i === 0 ? { metrics: { precision: fraction(hit[1]), recall: fraction(hit[2]) } } : {}) };
    });
    rows[2].metrics = { teamPrecision: fraction(submission[1]), teamRecall: fraction(submission[2]), teamF1: fraction(submission[3]) };
    rows[2].link = study;
    rows.push({ model: rows[2].model, submitter: rows[2].submitter, setting: 'Revised, ' + improved[0],
      score: fraction(improved[3]), metrics: { precision: fraction(improved[1]), recall: fraction(improved[2]) }, link: study });

    const chenBody = await fetchText(chen);
    const challenge = pmcTable(chenBody, 'ocz141-T2', 5, 7);
    const mdq = breakdown(pmcTable(chenBody, 'ocz141-T4', 13, 10), 3, false);
    if (!text(chenBody).includes('did not make it to the top 10') || !text(chenBody).includes('Med Data Quest') ||
        challenge[0][1] !== 'Internal test' || challenge[0][4] !== 'Challenge test' ||
        challenge[1].join() !== 'Task,Precision,Recall,F1,Precision,Recall,F1' || challenge[4][0] !== 'End to end' ||
        challenge[4].slice(4).map(fraction).join() !== [mdq.metrics.precision, mdq.metrics.recall, mdq.score].join()) {
      throw new Error('Changed Med Data Quest challenge result');
    }
    const [internalPrecision, internalRecall, internalF1] = challenge[4].slice(1, 4).map(fraction);
    rows.push({ model: 'Med Data Quest (n2c2 2018)', submitter: 'Med Data Quest, Inc', link: chen + '#ocz141-T2',
      setting: 'Challenge submission, knowledge-based concepts and Att-BiLSTM, 128 hidden units, dropout 0.5, learning rate and regulation 0.0001',
      score: mdq.score, metrics: { ...mdq.metrics, internalPrecision, internalRecall, internalF1 } });

    const kimBody = await fetchText(kim);
    const msc = breakdown(pmcTable(kimBody, 'ocz100-T3', 12, 7), 2, true);
    if (scores[3].model !== 'MSC' || msc.score !== rows[3].score || msc.metrics.recall > fraction(hit[2]) ||
        !text(kimBody).includes('Medical University of South Carolina') || !text(kimBody).includes('our system') ||
        !text(kimBody).includes('fourth among 28 teams')) throw new Error('Changed MSC challenge result');
    rows[3].metrics = msc.metrics;
    rows[3].link = kim + '#ocz100-T3';

    const yangBody = await fetchText(yang);
    const florida = pmcTable(yangBody, 'ocz144-T3', 9, 7);
    if (florida[1][1] !== 'strict' || florida[1][4] !== 'lenient' ||
        florida[2].join() !== 'Model,precision,recall,F1 score,precision,recall,F1 score' ||
        florida[3][0] !== 'LSTM-CRFs+SVMs-1 a' || florida[7][0] !== 'LSTM-CRFs+GB-4' || florida[8][0] !== 'RCNN-KB+GB-4' ||
        !text(yangBody).includes('final end-to-end system submitted during this challenge') ||
        scores[1].model !== 'UFL' || fraction(florida[3][6]) !== rows[1].score) throw new Error('Changed UFL test results');
    // Submitted pipeline and the two complete gradient-boosting systems, without the intervening component comparisons.
    for (const i of [3, 7, 8]) {
      const [strictPrecision, strictRecall, strictF1, precision, recall, score] = florida[i].slice(1).map(fraction);
      const row = { model: rows[1].model, submitter: rows[1].submitter, score, link: yang + '#ocz144-T3',
        setting: (i === 3 ? 'Challenge submission, ' : 'Revised, ') + florida[i][0].replace(/ a$/, ''),
        metrics: { strictPrecision, strictRecall, strictF1, precision, recall } };
      if (i === 3) rows[1] = row;
      else rows.push(row);
    }

    // The organizer calls the UTH entry ADDRESS and describes a joint model. Wei et al.
    // explicitly give the winning score to the CNN-RNN pipeline, with a separate JOINT score.
    const weiBody = await fetchText(wei);
    const ut = pmcTable(weiBody, 'ocz063-T3', 10, 7);
    if (ut[0].join() !== ',SVM,SVM + postprocessing,CNN-RNN,CNN-RNN + postprocessing,JOINT,JOINT + postprocessing' ||
        ut[9][0] !== 'Overall' || !text(weiBody).includes('micro lenient F1-score') ||
        types.some((label, i) => ut[i + 1][0] !== label + ' → Drug') ||
        scores[0].model !== 'UTH' || fraction(ut[9][4]) !== rows[0].score) throw new Error('Changed UTHealth pipeline results');
    for (const col of [4, 2, 6]) {
      const metrics = Object.fromEntries(types.map((_, i) => ['relation' + i, fraction(ut[i + 1][col])]));
      const pipeline = (col === 6 ? '' : 'Committee NER, ') + ut[0][col];
      const link = wei + '#ocz063-T3';
      if (col === 4) {
        rows[0].setting = 'Challenge winner, ' + pipeline + ' (Wei et al. Table 3, listed as ADDRESS by organizers)';
        rows[0].metrics = { ...rows[0].metrics, ...metrics };
        rows[0].link = link;
      } else {
        rows.push({ model: rows[0].model, submitter: rows[0].submitter, setting: 'Wei et al., ' + pipeline,
          score: fraction(ut[9][col]), metrics, link });
      }
    }

    // The rounded SVM result may repeat BCH. Keep the organizer's more precise value
    // and use only the distinct neural system from this comparison.
    const millerBody = await fetchText(miller);
    const neural = pmcTable(millerBody, 'T3', 11, 7);
    if (neural[0].join() !== 'Track 3,Precision,Precision,Recall,Recall,F1,F1' ||
        neural[1].join() !== ',SVM,Neural,SVM,Neural,SVM,Neural' || neural[10][0] !== 'Average' ||
        !text(millerBody).includes('micro-averaged results of the lenient evaluation') ||
        !text(millerBody).includes('Flair neural model')) throw new Error('Changed Miller et al. pipelines');
    const categories = neural.slice(2, 10).map(r => [r[0].replace(/^Drug-/, '').replace(/^Freq$/, 'Frequency'), r[2], r[4], r[6]]);
    rows.push({ model: 'Flair (n2c2 2018)', submitter: 'Miller, Geva and Dligach', link: miller + '#T3',
      setting: 'Neural pipeline, Flair entity tagger and bidirectional LSTM relation classifier',
      score: fraction(neural[10][6]), metrics: { precision: fraction(neural[10][2]), recall: fraction(neural[10][4]), ...relations(categories) } });
    rows.push(...await jointResults());
    return checked(rows, 21);
  },
};
export default board;
