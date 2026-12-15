// MultiADE Table 6 and Wegner et al. Table 3 both give ADE mention F1. Their test partitions
// differ. Record the study in every setting and link rows to the corresponding publication.
// MultiADE Table 5 trains separate drug name extractors. Table 7 covers additional entity types.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { createHash } from 'node:crypto';
import { fetchText, fetchBytes } from '../util.ts';
import { unzip } from '../../leaderboards/writingbench.ts';
import { pdfText } from './pdf-text.ts';
import { checked } from './arxiv-span-tables.ts';
import { jatsTable, publishedNumber } from './pub-jats.ts';

const feed = 'https://arxiv.org/pdf/2405.18015';
const plos = 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11918363/fullTextXML';
const plosLink = 'https://journals.plos.org/digitalhealth/article?id=10.1371/journal.pdig.0000468#pdig.0000468.t003';
const corpora = ['n2c2', 'MADE', 'PHEE', 'PsyTAR', 'CADEC', 'CADECv2'];

function multiRows(pdf: string, target: string): LeaderboardRow[] {
  const block = pdf.split(/\n\s*Table 6\s+Evaluation results, in terms of [^\n]+on recognising Adverse drug events\./)[1]?.split(/\n\s*Table 7\s+/)[0];
  const lines = block?.trim().split(/\n+/).map(s => s.trim().replace(/\s+/g, ' '));
  if (!lines || lines.length !== 19 || lines[0] !== 'Training Test' || lines[1] !== corpora.join(' ') + ' AVG' ||
      lines[2] !== 'LLM with in-context learning (5-shot)' || lines[5] !== 'Fine-tuned span-based models' ||
      lines[12] !== 'Fine-tuned generative models' || !pdf.includes('Llama-3-70B') ||
      !pdf.includes('We repeated the experiments three times using different random seeds.')) {
    throw new Error('Changed MultiADE Table 6');
  }
  const column = corpora.indexOf(target);
  const out: LeaderboardRow[] = [];
  for (const [i, model] of ['GPT-4', 'Llama-3'].entries()) {
    const [name, ...cells] = lines[i + 3].split(' ');
    if (name !== model || cells.length !== 7) throw new Error('Changed MultiADE five-shot entry');
    out.push({ model: model === 'Llama-3' ? 'Llama-3-70B' : name, setting: 'MultiADE, 5-shot',
      score: publishedNumber(cells[column], 100), link: feed + '#page=8' });
  }
  for (const [start, model] of [[6, 'RoBERTa span model'], [13, 'BART generative model']] as const) {
    for (const [j, train] of corpora.entries()) {
      const fields = lines[start + j].replaceAll(' ± ', '±').split(' ');
      const expected = start === 13 && train === 'CADEC' ? 'CADECv1' : train;
      if (fields.shift() !== expected || fields.length !== 7 || !fields.slice(0, 6).every(v => /^\d+\.\d±\d+\.\d$/.test(v))) {
        throw new Error('Changed MultiADE fine-tuning grid');
      }
      const [mean, sd] = fields[column].split('±');
      out.push({ model: model + ' (MultiADE)', score: publishedNumber(mean, 100), trials: 3,
        setting: 'MultiADE, fine-tuned on ' + train, metrics: { deviation: publishedNumber(sd, 100) }, link: feed + '#page=8' });
    }
  }
  return out;
}

// The PMC Open Data archive supplies the original Word attachments. Pin the article
// version and the exact compressed bytes before opening the small OOXML packages.
const supplements = {
  s002: '2733dc545e6347da00e540f4995648a492f0999222c591ac19c543de1f6caabd',
  s004: '73009a926b0651b13e33e12ba49d23da60e7626c20211345db6ff7ce34c19f34',
};
async function supplement(xml: string, id: keyof typeof supplements): Promise<string[][]> {
  const name = 'pdig.0000468.' + id + '.docx';
  if (!xml.includes('xlink:href="' + name + '"')) throw new Error('Missing Wegner attachment ' + id);
  const buf = Buffer.from(await fetchBytes('https://pmc-oa-opendata.s3.amazonaws.com/PMC11918363.1/' + name));
  if (createHash('sha256').update(buf).digest('hex') !== supplements[id]) throw new Error('Wegner attachment changed ' + id);
  const doc = unzip(buf).get('word/document.xml')?.toString('utf8');
  if (!doc || (doc.match(/<w:tbl>/g) ?? []).length !== 1) throw new Error('Missing Word table in ' + id);
  // Formatting can split a word or decimal between runs, including the CADEC header.
  const words = (s: string) => [...s.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)]
    .map(m => m[1]).join('').replace(/\s+/g, ' ').trim();
  const [head, corpora, measures, ...rows] = [...doc.matchAll(/<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/g)]
    .map(r => [...r[1].matchAll(/<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/g)].map(c => words(c[1])));
  if (head.join() !== 'Model,Knowledge resource,Corpora' || corpora.join() !== ',,CADEC,SMM4H,PsyTAR,ADE,TAC' ||
      measures.join() !== ',,P,R,F1,P,R,F1,P,R,F1,P,R,F1,P,R,F1' || !words(doc).includes('All scores are strict scores and given in %') ||
      rows.length !== (id === 's002' ? 12 : 23) || rows.some(r => r.length !== 17)) {
    throw new Error('Changed Wegner score table in ' + id);
  }
  return rows;
}

async function knowledgeRows(xml: string, target: string): Promise<LeaderboardRow[]> {
  const [header, sets, ...models] = jatsTable(xml, 'pdig.0000468.t003', 19, 7);
  if (header[0] !== 'Model' || header[1] !== 'Knowledge resource' || !header[2].includes('F 1 (in %)') ||
      sets.join('|') !== '||CADEC|SMM4H|PsyTAR|ADE|TAC' || !xml.includes('All scores are strict scores') ||
      !xml.includes('reserved 20% from each dataset')) throw new Error('Changed PLOS ADE test protocol');
  const column = sets.indexOf(target);
  const all = await supplement(xml, 's004');
  const linkPrediction = await supplement(xml, 's002');
  if (!xml.includes('link prediction as an alternative') || !xml.includes('graph concat AWS') ||
      !all.slice(17).every(x => x[0].startsWith('Graph concat AWS')) || !linkPrediction.every(x => x[0].includes(' LP + '))) {
    throw new Error('Inconsistent Wegner graph configurations');
  }
  // S3 repeats Table 3, then adds six subgraph configurations. S1 uses link prediction.
  for (const [i, row] of models.entries()) {
    if (row[0] !== all[i][0] || row[1].replace('–', '-') !== all[i][1] ||
        row.slice(2).some((v, j) => publishedNumber(v, 100) !== publishedNumber(all[i][4 + 3 * j], 100))) {
      throw new Error('Wegner Table 3 disagrees with S3 at row ' + i);
    }
  }
  const offset = 2 + (column - 2) * 3;
  return [...all, ...linkPrediction].map((row, i) => {
    // Preserve the exact labels, including S3's repeated BioBERT and S1's "Graph conca".
    const [model, resource] = row;
    if (!['-', 'DRUG', 'DRUGO_SYMP', 'SYMP'].includes(resource)) throw new Error('Unknown knowledge resource');
    const [precision, recall, score] = row.slice(offset, offset + 3).map(s => publishedNumber(s, 100));
    const attachment = i >= all.length ? 's002' : 's004';
    return { model: model + ' (Wegner et al.)', setting: 'Wegner et al., 20% test' + (resource === '-' ? '' : ', ' + resource),
      score, metrics: { precision, recall }, link: plosLink.replace('t003', attachment) };
  });
}

export function adeBoard(benchmark: 'cadec' | 'psytar'): Leaderboard {
  const target = benchmark === 'cadec' ? 'CADEC' : 'PsyTAR';
  return {
    benchmark, static: 'paper', feed, url: 'https://arxiv.org/abs/2405.18015',
    terms: 'Dai et al., Journal of Biomedical Informatics, Table 6, via arXiv. Wegner et al., PLOS Digital Health, Tables 3, S1 and S3, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).',
    headline: 'F1 for adverse drug event mentions in ' + target + '. MultiADE and Wegner et al. use different test partitions, identified in each setting.',
    stats: {
      deviation: { name: 'F1 standard deviation', unit: '%', better: 'lower' },
      precision: { name: 'Strict precision', unit: '%', better: 'higher' },
      recall: { name: 'Strict recall', unit: '%', better: 'higher' },
    },
    async fetch() {
      const [pdf, xml] = await Promise.all([pdfText(feed), fetchText(plos)]);
      return checked([...multiRows(pdf, target), ...await knowledgeRows(xml, target)], 49);
    },
  };
}
