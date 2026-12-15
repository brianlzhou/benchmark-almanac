// The authors split ACI-Bench into three 40-dialogue tests. MedHELM evaluates all 120 together.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { medhelmGroup } from '../lib/boards/pub-medhelm-groups.ts';
import { pmcTable } from '../lib/boards/pub-clinical-tables.ts';
import { publishedNumber } from '../lib/boards/pub-jats.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const group = medhelmGroup('aci-bench', 'aci_bench',
  'MedHELM reports the mean score from its panel of language model judges across all 120 test dialogues.');
const paper = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13267972/';
const board: Leaderboard = {
  ...group,
  terms: group.terms + ' Extended Data Tables 1 and 3 in the MedHELM article are subject to its publication terms.',
  async fetch() {
    const rows = await group.fetch();
    const body = await fetchText(paper);
    const tasks = pmcTable(body, 'T2', 38, 6);
    const comparison = pmcTable(body, 'T4', 24, 6);
    const aci = comparison[10];
    if (tasks[0][2] !== 'Instances Evaluated' || tasks[14][1] !== 'ACI-Bench [ME31]' || tasks[14][2] !== '120' ||
        comparison[0].slice(3).join() !== 'Qwen-2.5-7B-instruct,Phi-3.5-mini-instruct,MedGemma-4b-it' ||
        aci.slice(0, 3).join() !== 'Clinical Note Generation,ACI-Bench,LLM Jury') throw new Error('Changed MedHELM public comparison');
    for (const [i, model] of comparison[0].slice(3).entries()) {
      rows.push({ model, setting: 'MedHELM paper, smaller open-source models', score: publishedNumber(aci[i + 3], 5),
        metrics: { eval: Number(tasks[14][2]) }, link: paper + '#T4' });
    }
    return checked(rows, 16);
  },
};
export default board;
