// These systems take the raw 500 test abstracts and must recover both normalized
// entity IDs before a relation can count. Do not use disease tagging alone, or
// classification given gold entities, as a whole-pipeline score.
import type { Leaderboard, BoardStat, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { jatsTable, publishedNumber } from '../lib/boards/pub-jats.ts';

const article = (pmc: string) => 'https://pmc.ncbi.nlm.nih.gov/articles/PMC' + pmc + '/';
const xml = (pmc: string) => 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC' + pmc + '/fullTextXML';
const feed = xml('4808251');
const organizers = 'https://www.ncbi.nlm.nih.gov/research/bionlp/RESTful/pmcoa.cgi/BioC_xml/PMC4799720/unicode';
const stats: Record<string, BoardStat> = {
  response: { name: 'Relation extraction response time', unit: 'seconds', better: 'lower' },
  dnerMs: { name: 'Disease normalization response time', unit: 'ms', better: 'lower' },
  tp: { name: 'True positive relations', unit: 'count', better: 'higher' },
  fp: { name: 'False positive relations', unit: 'count', better: 'lower' },
  fn: { name: 'False negative relations', unit: 'count', better: 'lower' },
  threshold: { name: 'SVM decision threshold', unit: 'score' },
};
const types = {
  cid: 'End-to-end relation', gold: 'Relation with gold entities',
  chemical: 'Chemical concept', disease: 'Disease concept', both: 'Combined entity normalization',
  chemicalSpan: 'Chemical mention', diseaseSpan: 'Disease mention', bothSpan: 'Combined entity mention',
};
for (const [key, label] of Object.entries(types)) {
  for (const metric of ['Precision', 'Recall', 'F1']) {
    if (key !== 'cid' || metric !== 'F1') stats[key + metric] = { name: label + ' ' + metric, unit: '%', better: 'higher' };
  }
}

type Values = Record<string, number>;
function triplet(key: keyof typeof types, cells: string[], offset: number, fraction = false): Values {
  const out: Values = {};
  for (const [i, suffix] of ['Precision', 'Recall', 'F1'].entries()) {
    const v = publishedNumber(cells[offset + i], fraction ? 1 : 100);
    out[key + suffix] = fraction ? Math.round(v * 10000) / 100 : v;
  }
  return out;
}
function result(model: string, setting: string, link: string, metrics: Values, team?: string): LeaderboardRow {
  const { cidF1, ...rest } = metrics;
  const submitter = team ?? (model === 'CD-REST' ? 'Xu et al.' : model === 'HITSZ_CDR' ? 'Li et al.' :
    model.startsWith('Alam') ? 'Alam et al.' : 'Peng et al.');
  return { model, submitter, score: cidF1, setting, link, metrics: rest };
}

const board: Leaderboard = {
  benchmark: 'bc5cdr', static: 'paper', url: article('4808251'), feed, stats,
  terms: 'The BioCreative V organizers and participating teams published these tables in Database (2016) and Journal of Cheminformatics (2016). The article licences apply.',
  headline: 'End-to-end F1 for chemical-induced disease relations from raw abstracts. Each correct relation requires the system to identify the linked chemical and disease concepts.',
  async fetch() {
    const [xu, li, alam, peng, report] = await Promise.all([feed, xml('4911788'), xml('4869795'), xml('5054544'), organizers].map(url => fetchText(url)));
    const xuEnt = jatsTable(xu, 'baw036-T3', 8, 10);
    const xuRel = jatsTable(xu, 'baw036-T4', 5, 7);
    const xuRuns = jatsTable(xu, 'baw036-T6', 6, 6);
    const submitted = text(xu).match(/Our best submission in the challenge \(using strategy in CID Run #1 with the post-processing module\) achieved the highest F -score \((0\.\d+)\)/);
    const pengRel = jatsTable(peng, 'Tab5', 11, 7);
    const pengEnt = jatsTable(peng, 'Tab4', 3, 4);
    if (xuRel[0][1] !== 'End-to-end' || xuRel[0][4] !== 'Gold-standard' || xuRel[1].slice(1).join() !== 'P,R,F,P,R,F' ||
        xuRel[4][0] !== 'C S + C D' || xuRuns[1].join() !== ['1', '1', '1', ...xuRel[4].slice(1, 4)].join() ||
        xuEnt[0][4] !== 'Concept-level' || xuEnt[0][7] !== 'Mention-level' || xuEnt[2].slice(0, 2).join() !== 'CNER,1' ||
        xuEnt[5].slice(0, 2).join() !== 'DNER,1' || !submitted) throw new Error('Changed CD-REST system or test set');
    if (pengRel[0][1] !== 'Using text-mined entity mentions' || pengRel[0][4] !== 'Using gold entity mentions' ||
        pengRel[1].slice(1).join() !== 'Precision,Recall,F-score,Precision,Recall,F-score' ||
        pengRel[4][0] !== 'Best team results' || pengRel[6][0] !== '2. Train + dev' || pengRel[10][0] !== '6. Train + dev + 18,410' ||
        pengEnt[1][0] !== 'Disease concepts' || pengEnt[2][0] !== 'Chemical concepts') throw new Error('Changed BC5 test table');
    // Xu identifies the winning challenge run and gives F1. Peng supplies its precision and recall.
    // The official 18-team stack uses cross-validation on the challenge test set.
    // The organizers' crowdsourcing comparison uses just 100 training abstracts.
    const cidTables = report.split('<passage>').filter(p => p.includes('key="id">baw032-T3<') && p.includes('key="type">table<'));
    const official = cidTables[0]?.match(/<text>(CID\tP\tR\tF\t[\s\S]+?)<\/text>/)?.[1].split('\t').map(s => s.trim()).filter(Boolean);
    if (cidTables.length !== 1 || official?.slice(4, 8).join() !== ['Best team result', ...pengRel[4].slice(1, 4)].join() ||
        !report.includes('57.03% (Team 288)') || !report.includes('18 teams successfully submitted CID results in 46 runs')) {
      throw new Error('Mismatch with official BioCreative V CID results');
    }
    const winner = triplet('cid', pengRel[4], 1);
    if ((winner.cidF1 / 100).toFixed(4) !== submitted[1]) throw new Error('Disagreement on BioCreative V winning score');
    const xuDetails = {
      ...triplet('chemical', xuEnt[2], 4, true), ...triplet('chemicalSpan', xuEnt[2], 7, true),
      ...triplet('disease', xuEnt[5], 4, true), ...triplet('diseaseSpan', xuEnt[5], 7, true),
    };
    const rows = [
      result('CD-REST', 'BioCreative V, team 288, CID run 1 with post-processing', article('4808251'), { ...winner, ...xuDetails }),
      result('CD-REST', 'Revised, sentence and document classifiers', article('4808251') + '#baw036-T4',
        { ...triplet('cid', xuRel[4], 1, true), ...triplet('gold', xuRel[4], 4, true), ...xuDetails }),
    ];
    const liSpans = jatsTable(li, 'baw077-T3', 7, 7);
    const liEnt = jatsTable(li, 'baw077-T4', 10, 7);
    const liRel = jatsTable(li, 'baw077-T5', 7, 4);
    if (!li.includes('HITSZ_CDR') || liSpans[6][0] !== 'Stacked ensemble' || liEnt[9][0] !== 'Mapping directly' || liRel[6][0] !== 'Mapping directly' ||
        liRel[0].join() !== 'Method,P,R,F1' || [liSpans, liEnt].some(t => t[0][1] !== 'Chemical' ||
          t[0][4] !== 'Disease' || t[1].slice(1).join() !== 'P,R,F1,P,R,F1')) throw new Error('Changed HITSZ_CDR results');
    rows.push(result('HITSZ_CDR', 'Stacked ensemble and direct mapping', article('4911788') + '#baw077-T5', {
      ...triplet('cid', liRel[6], 1), ...triplet('chemical', liEnt[9], 1), ...triplet('disease', liEnt[9], 4),
      ...triplet('chemicalSpan', liSpans[6], 1), ...triplet('diseaseSpan', liSpans[6], 4),
    }));
    const are = jatsTable(alam, 'baw071-T8', 9, 10);
    const ner = jatsTable(alam, 'baw071-T6', 4, 4);
    if (are[0][1] !== 'Document-level' || are[1].slice(1, 4).join() !== 'P,R,F 1' || are[5][0] !== 'ARE' ||
        are[6][0] !== 'BioCreative V' || are[8][0] !== 'All-feats' || ner.map(r => r[0]).join() !== ',Chemical,Disease,Chemical+Disease') {
      throw new Error('Changed automatically recognized entity results');
    }
    const details: Values = {};
    for (const [i, key] of (['chemical', 'disease', 'both'] as const).entries()) {
      const cells = ner[i + 1].slice(1).map(c => /^([\d.]+)\(([\d.]+)\)$/.exec(c));
      if (cells.some(c => !c)) throw new Error('Missing mention result');
      Object.assign(details, triplet(key, cells.map(c => c![1]), 0), triplet((key + 'Span') as keyof typeof types, cells.map(c => c![2]), 0));
    }
    for (const [i, setting] of [[6, 'BioCreative V'], [8, 'Revised, all features']] as const) {
      rows.push(result('Alam et al. document classifier', setting, article('4869795') + '#baw071-T8',
        { ...triplet('cid', are[i], 1), ...details }));
    }
    for (const [i, setting] of [[6, 'Train and development'], [10, 'Train and development plus 18,410 weakly labeled abstracts']] as const) {
      rows.push(result('Peng et al. with tmChem and DNorm', setting, article('5054544') + '#Tab5', {
        ...triplet('cid', pengRel[i], 1), ...triplet('gold', pengRel[i], 4),
        ...triplet('chemical', pengEnt[2], 1), ...triplet('disease', pengEnt[1], 1),
      }));
    }
    const le = await fetchText(xml('4962668'));
    const leDner = jatsTable(le, 'baw102-T3', 8, 5);
    const leCid = jatsTable(le, 'baw102-T4', 11, 5);
    const cidSeconds = text(le).match(/Our system response time was ([\d.]+) s\./);
    const dnerMs = text(le).match(/smallest response time \((\d+) ms, ranked no\. 2\)/);
    if (!le.includes('UET-CAM') || !cidSeconds || !dnerMs ||
        !text(le).includes('our two models on the Test set') ||
        [leDner, leCid].some(t => t[0].slice(2).join() !== 'P (%),R (%),F (%)') ||
        leDner[5][0] !== leCid[4][0] || !leCid[4][0].startsWith('Our system in BioCreative V') ||
        !leDner[6][0].startsWith('Our improved system') || leCid[6][0] !== 'Our improved system' ||
        leCid[5][0] !== '(SVM+ CR MPS)' || leCid[7][0] !== '(SVM+ CR MPS+ silverCID corpus)') {
      throw new Error('Changed UET-CAM challenge and revised systems');
    }
    for (const i of [0, 1]) {
      rows.push(result('UET-CAM', i ? 'Revised, multi-pass sieve and SVM with SilverCID' : 'BioCreative V, multi-pass sieve and SVM',
        article('4962668') + '#baw102-T4', {
          ...triplet('cid', leCid[4 + 2 * i], 2), ...triplet('disease', leDner[5 + i], 2),
          ...(i ? {} : { response: publishedNumber(cidSeconds[1]), dnerMs: publishedNumber(dnerMs[1]) }),
        }, 'Le et al.'));
    }

    const gu = await fetchText(xml('4822558'));
    const counts = jatsTable(gu, 'baw042-T4', 7, 8);
    const gold = jatsTable(gu, 'baw042-T3', 4, 4);
    if (counts[0].join() !== 'Methods,RT,No. of TP,No. of FP,No. of FN,P (%),R (%),F (%)' ||
        !counts[3][0].startsWith('Xu et al.') || !counts[4][0].startsWith('Pons et al.') ||
        counts[5][0] !== 'Our online results' || counts[6][0] !== 'Approach in this article' ||
        !text(gu).includes('Both of our current and online systems employed tmChem') ||
        gold[3][0] !== 'Final CID Relation' || gold[0].slice(1).join() !== 'P (%),R (%),F (%)') {
      throw new Error('Changed Gu et al. comparison');
    }
    const detailsFor = (i: number) => {
      const [response, tp, fp, fn] = counts[i].slice(1, 5).map(s => publishedNumber(s));
      if (tp + fn !== 1066) throw new Error('Unexpected number of test relations');
      return { response, tp, fp, fn };
    };
    Object.assign(rows[0].metrics!, detailsFor(3));
    for (const i of [5, 6]) {
      rows.push(result('Gu et al. maximum entropy classifier', i === 5 ? 'BioCreative V, lexical features' :
        'Revised, syntactic parsing and hypernym filtering', article('4822558') + '#baw042-T4',
      { ...triplet('cid', counts[i], 5), ...detailsFor(i), ...(i === 6 ? triplet('gold', gold[3], 1) : {}) }, 'Gu et al.'));
    }

    const zhou = await fetchText(xml('4831723'));
    const compare = jatsTable(zhou, 'baw048-T8', 6, 4);
    if (compare[0].join() !== 'System,P (%),R (%),F (%)' || compare[1][0] !== 'Ours (golden)' ||
        compare[2][0] !== 'Ours (NER)' || compare[3].slice(1).join() !== pengRel[4].slice(1, 4).join() ||
        !compare[4][0].startsWith('Pons et al.') || !compare[5][0].startsWith('Lowe et al.') ||
        !text(zhou).includes('top three systems') || !text(zhou).includes('LeadMine: disease identification')) {
      throw new Error('Changed Zhou et al. end-to-end results');
    }
    rows.push(result('Zhou et al. hybrid classifier', 'tmChem and DNorm without UMLS Metathesaurus',
      article('4831723') + '#baw048-T8', { ...triplet('cid', compare[2], 1), ...triplet('gold', compare[1], 1) }, 'Zhou et al.'));
    rows.push(result('Lowe et al. (BioCreative V)', 'Challenge result reported by Zhou et al.',
      article('4831723') + '#baw048-T8', triplet('cid', compare[5], 1), 'Lowe et al.'));

    const pons = await fetchText(xml('4831722'));
    const rel = jatsTable(pons, 'baw046-T5', 7, 6);
    const peregrine = jatsTable(pons, 'baw046-T2', 3, 4);
    // Both Pons tables put recall before precision. Three submitted configurations
    // were retested after a server race condition. Keep the official result separately.
    if ([rel, peregrine].some(t => t[0].slice(-3).join() !== 'Recall,Precision,F-score') ||
        rel[0][2] !== 'Threshold *' || rel.slice(1, 4).map(r => r[2]).join() !== '0.20,0.30,0.40' ||
        rel.slice(1, 4).some(r => r[1] !== 'tmChem, Peregrine challenge') ||
        rel[5][0] !== 'SVM, all post-challenge features' || rel[5][1] !== 'tmChem, Peregrine post-challenge' ||
        rel[6][1] !== 'Gold standard' || rel[6][2] !== rel[5][2] ||
        peregrine[1][0] !== 'Peregrine, challenge' || peregrine[2][0] !== 'Peregrine, post challenge' ||
        !text(pons).includes('we submitted three runs') || !text(pons).includes('race-conditions during the challenge') ||
        !text(pons).includes('RELigator')) throw new Error('Changed RELigator evaluation');
    const ponsValues = (key: 'cid' | 'gold' | 'disease', row: string[]) => {
      const [r, p, f] = row.slice(-3);
      return triplet(key, [p, r, f], 0, true);
    };
    rows.push(result('RELigator', 'BioCreative V, official server result', article('4831723') + '#baw048-T8',
      { ...triplet('cid', compare[4], 1), ...detailsFor(4), ...ponsValues('disease', peregrine[1]) }, 'Pons et al.'));
    for (const i of [1, 2, 3, 5]) {
      const description = i === 5 ? 'Post-challenge features and Peregrine' : 'Challenge features and Peregrine, corrected server';
      rows.push(result('RELigator', description + ', threshold ' + rel[i][2], article('4831722') + '#baw046-T5', {
        ...ponsValues('cid', rel[i]), ...ponsValues('disease', peregrine[i === 5 ? 2 : 1]),
        threshold: publishedNumber(rel[i][2], 1), ...(i === 5 ? ponsValues('gold', rel[6]) : {}),
      }, 'Pons et al.'));
    }

    // Table 2 prints R before P. The abstract confirms 63% recall for the best
    // run despite the reversed labels in the paragraph after the table.
    const bravo = await fetchText(xml('4908671'));
    const combined = jatsTable(bravo, 'baw094-T2', 11, 7);
    const methods = ['Patterns then BeFree then expert knowledge', 'Union of all three methods',
      'Union with patterns restricted to titles'];
    if (combined[0].join() !== 'Exp.,Method,Train data,Level,R,P,F' ||
        !text(bravo).includes('highest Recall of the challenge (63%)') ||
        !text(bravo).includes('NER results of DNorm and tmChem provided by the BC5 organizers') ||
        !text(bravo).includes('evaluated against the full BC5') ||
        !text(bravo).includes('the CID pattern approach is only applied to the title')) throw new Error('Changed BeFree evaluation');
    for (const [i, method] of methods.entries()) {
      const [exp, name, train, level, r, p, f] = combined[8 + i];
      if (exp !== String(12 + i) || name !== 'Run no. ' + (i + 1) || train !== 'BC5 T+D + crowdCID' || level !== 'Both') {
        throw new Error('Changed BeFree submissions');
      }
      rows.push(result('BeFree hybrid', 'BioCreative V, ' + name + ', ' + train + '. ' + method + ', therapeutic relations filtered',
        article('4908671') + '#baw094-T2', triplet('cid', [p, r, f], 0), 'Bravo et al.'));
    }
    return checked(rows, 21);
  },
};
export default board;
