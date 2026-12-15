// Use the four-label Track 3 results. The Track 1 scores in the same table refer to medication.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { gatorPaper, gatorTable, gatorTerms } from '../lib/boards/pub-gatortron.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fraction, pmcTable } from '../lib/boards/pub-clinical-tables.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { jatsTable, publishedNumber } from '../lib/boards/pub-jats.ts';

const organizers = 'https://pmc-oa-opendata.s3.amazonaws.com/PMC11178099.319/PMC11178099.319.xml';
const official = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11178099/';
const methods: Record<string, string> = {
  CMU: 'ClinicalBERT ensemble with Bayesian inference',
  Yale: 'RoBERTa-Large with an additional NER tagger',
  UWisc: 'MetaMap, Entity-BERT and LightGBM',
  UDuisburg: 'CRF, BERT and ClinicalBERT ensemble',
  JHU: 'ClinicalBERT majority vote',
  UMass: 'BioClinicalLongformer, ClinicalLongformer and LSTM ensemble',
  UFL: 'GatorTron',
  'Dalian-Minzu': 'T5 cloze prompts',
};

const wisconsin = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11449588/';
const yale = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10197152/';
const board: Leaderboard = {
  benchmark: 'n2c2-2022-assessment-plan-reasoning', static: 'paper', url: official + '#T2', feed: organizers,
  terms: gatorTerms + ' The 2022 n2c2 organizers’ report and team manuscripts are available via PubMed Central.',
  headline: 'The challenge ranks four-way assessment–plan classification by macro F1. The table also shows later evaluations on the same test set.',
  parts: {
    direct: { name: 'Direct', unit: 'score' },
    indirect: { name: 'Indirect', unit: 'score' },
    neither: { name: 'Neither', unit: 'score' },
    notRelevant: { name: 'Not relevant', unit: 'score' },
  },
  stats: {
    submissions: { name: 'Runs submitted by the team', unit: 'count' },
    teamMean: { name: 'Team mean macro F1', unit: 'score', better: 'higher' },
    teamMedian: { name: 'Team median macro F1', unit: 'score', better: 'higher' },
    teamMin: { name: 'Team minimum macro F1', unit: 'score', better: 'higher' },
    micro: { name: 'Micro F1', unit: 'score', better: 'higher' },
    development: { name: 'Development macro F1', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const [table, uw, y] = await Promise.all([gatorTable('n2c2'), fetchText(wisconsin), fetchText(yale)]);
    const report = await fetchText(organizers);
    const [teams, ...membership] = jatsTable(report, 'T1', 9, 4);
    const [rank, , ...ranking] = jatsTable(report, 'T2', 10, 3);
    const [summary, , ...distributions] = jatsTable(report, 'T3', 12, 6);
    const [labels, , ...scores] = jatsTable(report, 'T4', 12, 5);
    const [protocol, ...configs] = jatsTable(report, 'T7', 9, 7);
    if (teams.join() !== 'Team,Institutions,Country,# Runs' || rank.join() !== 'Rank,Teams,Macro F1' ||
        summary.join() !== 'Teams,Mean F1,Median F1,Min F1,Max F1,SD F1' ||
        labels.join() !== 'Teams,Direct,Indirect,Neither,Not Relevant' ||
        protocol[1] !== 'Methods' || !text(report).includes('29 submissions of system output') ||
        membership.reduce((s, r) => s + publishedNumber(r[3]), 0) !== 29) throw new Error('Changed Track 3 results');
    const rows: LeaderboardRow[] = ranking.map(([position, name, f1], i) => {
      const identity = membership.find(r => r[0].endsWith('(' + name + ')'));
      const distribution = distributions.find(r => r[0] === name);
      const parts = scores.find(r => r[0] === name);
      if (!identity || !parts || !distribution || distribution[4] !== f1 || Number(position) !== i + 1 ||
          name !== configs[i][0] || !methods[name] || (i < 4 && table[i].join() !== [name, f1].join())) {
        throw new Error('Track 3 team mismatch for ' + name);
      }
      const [, mean, median, min, , sd] = distribution;
      const [direct, indirect, neither, notRelevant] = parts.slice(1).map(fraction);
      return {
        model: name + ' (n2c2 2022 Track 3)', score: fraction(f1), submitter: name, setting: 'Challenge, ' + methods[name],
        metrics: { direct, indirect, neither, notRelevant, submissions: publishedNumber(identity[3]),
          teamMean: fraction(mean), teamMedian: fraction(median), teamMin: fraction(min), teamMeanSd: fraction(sd) },
      };
    });
    for (const [name, f1] of table.slice(4)) {
      const size = /^GatorTronGPT-(5|20)B$/.exec(name);
      if (!size) throw new Error('Unexpected Track 3 comparison model');
      rows.push({ model: name, score: fraction(f1), setting: 'Soft prompting, frozen model', params: Number(size[1]),
        link: gatorPaper + '#ocae078-T2' });
    }
    const [head, sub, ...models] = pmcTable(uw, 'T3', 9, 5);
    const combiner = models.at(-1)!;
    const entry = rows.find(r => r.submitter === 'UWisc');
    if (!entry || head.join('|') !== 'Model|Macro-F1|Macro-F1|Micro-F1|Micro-F1' ||
        sub.join('|') !== 'Model|MetaMap|MedCat|MetaMap|MedCat' || combiner[0] !== 'Combiner' ||
        entry.score.toFixed(3) !== combiner[1] || !text(uw).includes('Submission 3: Output of the combiner')) {
      throw new Error('Wisconsin results disagree with the 2022 n2c2 ranking');
    }
    // The authors report three submissions. Keep the more precise challenge score for submission 3.
    if (entry.metrics?.submissions !== 3) throw new Error('Expected three Wisconsin submissions');
    entry.metrics.micro = fraction(combiner[3]);
    entry.setting = 'Challenge submission 3, MetaMap combiner with Entity-BERT and LightGBM';
    entry.link = wisconsin + '#T3';
    for (const [i, model] of ['ICD+Pct', 'ICD+Emb'].entries()) {
      const row = models.find(r => r[0] === model);
      if (!row || !text(uw).includes('Submission ' + (i + 1) + ': Output of Model ' + (i === 0 ? model : 'ICD+TypeEmb'))) {
        throw new Error('Changed Wisconsin submissions');
      }
      // The three official runs have distinct scores, including after rounding
      // to the team paper's three decimals. Table 3 gives their min, median and max.
      const score = i === 0 ? entry.metrics.teamMedian : entry.metrics.teamMin;
      if (score.toFixed(3) !== row[1]) throw new Error('Wisconsin run does not match official summary');
      rows.push({ model: entry.model, submitter: entry.submitter, setting: 'Challenge submission ' + (i + 1) + ', MetaMap ' + model,
        score, metrics: { micro: fraction(row[3]) }, link: entry.link });
    }
    rows.push({ model: entry.model, submitter: entry.submitter, setting: 'Post-challenge, MedCat combiner',
      score: fraction(combiner[2]), metrics: { micro: fraction(combiner[4]) }, link: entry.link });
    // Socrates et al. select the raw S&O pipeline on validation. Keep its test result, never the
    // higher development score quoted in the abstract or the best test cell in the ablation table.
    const [cols, ...tests] = pmcTable(y, 'T5', 13, 4);
    const final = tests.find(r => r[0] === 'S&O Integration' && r[1] === 'Pipeline + S&O');
    if (!final || cols[3] !== 'Test Set Macro-F1' || !text(y).includes(final[3] + '% on the test set')) {
      throw new Error('Cannot verify Yale final pipeline test F1');
    }
    rows.push({ model: 'Yale (n2c2 2022 Track 3)', submitter: 'Yale', setting: 'Post-challenge, Pipeline + S&O',
      score: fraction(String(Number(final[3]) / 100)), metrics: { development: fraction(String(Number(final[2]) / 100)) },
      link: yale + '#T5' });
    return checked(rows, 14);
  },
};
export default board;
