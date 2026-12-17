// The authors split ACI-Bench into three 40-dialogue tests. MedHELM evaluates all 120 together.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { medhelmGroup } from '../lib/boards/pub-medhelm-groups.ts';
import { jatsTable, publishedNumber } from '../lib/boards/pub-jats.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const group = medhelmGroup('aci-bench', 'aci_bench',
  'MedHELM reports the mean score from its panel of language model judges across all 120 test dialogues.');
const paper = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13267972/';
// PMC directs automated readers to OAI-PMH. Keep the article link for people.
const xml = 'https://pmc.ncbi.nlm.nih.gov/api/oai/v1/mh/?verb=GetRecord&identifier=oai:pubmedcentral.nih.gov:13267972&metadataPrefix=pmc';

export function smallModelScores(body: string) {
  if (body.split('<record>').length !== 2 || !body.includes('<identifier>oai:pubmedcentral.nih.gov:13267972</identifier>') ||
      !body.includes('<article-id pub-id-type="pmcid-ver">PMC13267972.1</article-id>') ||
      !body.includes('<article-id pub-id-type="doi">10.1038/s41591-025-04151-2</article-id>') ||
      !body.includes('<setSpec>pmc-open</setSpec>') || !body.includes('This file is available for text mining.'))
    throw new Error('Review MedHELM article version and reuse terms');
  const tasks = jatsTable(body, 'T2', 38, 6);
  const comparison = jatsTable(body, 'T4', 24, 6);
  const aci = comparison[10];
  if (tasks[0][2] !== 'Instances Evaluated' || tasks[14][1] !== 'ACI-Bench [ME31]' || tasks[14][2] !== '120' ||
      comparison[0].slice(3).join() !== 'Qwen-2.5-7B-instruct,Phi-3.5-mini-instruct,MedGemma-4b-it' ||
      aci.slice(0, 3).join() !== 'Clinical Note Generation,ACI-Bench,LLM Jury' ||
      aci.slice(3).join() !== '4.264,4.055,4.249') throw new Error('Changed MedHELM public comparison');
  return comparison[0].slice(3).map((model, i) => ({
    model, setting: 'MedHELM paper, smaller open-source models', score: publishedNumber(aci[i + 3], 5),
    metrics: { eval: Number(tasks[14][2]) }, link: paper + '#T4',
  }));
}

const board: Leaderboard = {
  ...group,
  terms: group.terms + ' The MedHELM manuscript permits text mining. PMC serves Extended Data Tables 1 and 3 through OAI-PMH.',
  async fetch() {
    const rows = await group.fetch();
    if (rows.length !== 13 || rows.some(r => r.score < 1 || r.score > 5)) {
      throw new Error('Review ACI-Bench MedHELM v4 group');
    }
    return checked([...rows, ...smallModelScores(await fetchText(xml, { redirect: 'error' }))], 16);
  },
};
export default board;
