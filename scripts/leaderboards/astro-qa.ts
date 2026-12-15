// Li et al., Scientific Data 12 (2025). Fig. 6 prints the DGscores at the bar ends.
// The part tables report different measures. DGscore cannot be reconstructed by averaging them.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { guardW4Snapshot } from '../lib/boards/lb-w4-hf-util.ts';
import { jatsTable, publishedNumber } from '../lib/boards/pub-jats.ts';

const feed = 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11920588/fullTextXML';
const image = 'https://cdn.ncbi.nlm.nih.gov/pmc/blobs/dbbc/11920588/860df5a4ba4b/41597_2025_4613_Fig6_HTML.jpg';
const fingerprint = '6836d57e712296148da7a1dde3294d7af85f69b5cd8c254c8f9f51acc7f29889';
// Table 2 gives the study's names. The only AstroSage in Tables 2, 4, 5 is the 8B system
// styled AstroSage3-8B in the plot. Table 4 shortens the sole 110B Qwen1.5 to Qwen-110B.
const labels: [string, number][] = [
  ['GPT-4o', 1981.77], ['GPT-4 Turbo', 1880.62], ['DeepSeek-V2', 1755.3], ['Qwen-MAX', 1751.22],
  ['Qwen1.5-110B', 1682.8], ['GLM-4', 1625.96], ['Qwen1.5-72B', 1607.01], ['SparkV3.5', 1557.07],
  ['Llama3-70B', 1491.99], ['GeMini-Pro', 1288.69], ['Mixtral 8 × 22B', 1221.56], ['InternLM2-20B', 1142.21],
  ['Qwen1.5-32B', 1046.69], ['StarWhisper3', 1036.89], ['Llama3-8B', 1010.3], ['Mixtral 8 × 7B', 992.55],
  ['Qwen1.5-14B', 977.85], ['Qwen1.5-7B', 898.68], ['GPT-3.5 Turbo', 888.02], ['Qwen1.5-MoE-A2.7B', 887.28],
  ['InternLM2-7B', 829.22], ['AstroLLaMA2-70B', 817.16], ['AstroSage-8B', 788.67], ['Baichuan2-7B', 639.87],
  ['ChatGLM3-6B', 627.56], ['Baichuan2-13B', 610.17], ['ChatGLM2-6B', 542.8],
];
const measures = ['BLEU', 'ROUGE-1', 'ROUGE-2', 'ROUGE-L', 'chrF'];
const parts: NonNullable<Leaderboard['parts']> = {
  smc4: { name: 'Single choice, four options', unit: '%', group: 'Objective questions' },
  smc5: { name: 'Single choice, five options', unit: '%', group: 'Objective questions' },
  mmc: { name: 'Multiple selection', unit: 'score', group: 'Objective questions', note: 'Total points including partial credit.' },
  ju: { name: 'Judgment', unit: '%', group: 'Objective questions' },
  mt: { name: 'Matching', unit: '%', group: 'Objective questions' },
};
for (const [key, group] of [['tm', 'Terminology'], ['sq', 'Short answer']]) {
  for (const name of measures) parts[key + name.replaceAll('-', '')] = { name, group, unit: 'score' };
}

// Table 6 is a separate prompt study, explicitly labeled in its own units.
const tests = ['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'Std. Dev.'];
const conditions = ['Default', 'Astronomy expert'];
const studyKey = (group: number, i: number) =>
  (group === 0 ? 'defaultPrompt' : 'expertPrompt') + (i === 8 ? 'Sd' : tests[i]);
const studyStats = Object.fromEntries(conditions.flatMap((condition, group) => tests.map((test, i) =>
  [studyKey(group, i), {
    name: 'Prompt study, ' + condition + ', ' + (i === 8 ? 'standard deviation' : test),
    unit: 'score',
    note: i === 8 ? 'Table 6 reports variation across P0 through P7 in this system condition, separate from DGscore.' :
      'Table 6 reports this prompt result on its own scale, separate from the DGscore ranking.',
  }])));
const board: Leaderboard = {
  benchmark: 'astro-qa', static: 'paper', feed, url: 'https://www.nature.com/articles/s41597-025-04613-9#Fig6',
  terms: 'Jie Li et al., Scientific Data, Figure 6 and Tables 2, 4 and 5, transcribed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).',
  headline: 'DGscore weights answer quality by question type and difficulty. The authors used the best of five zero-shot answers per question.',
  parts,
  stats: {
    ...studyStats,
    contextK: { name: 'Context window', unit: 'thousands' },
    pretrainB: { name: 'Pre-training tokens', unit: 'billions' },
    pretrainFloorB: { name: 'Pre-training tokens, lower bound', unit: 'billions', note: 'The authors report more than this many tokens.' },
  },
  async fetch() {
    const body = await fetchText(feed);
    const rows = await chartRows(image, fingerprint, labels.map(([model, score]) => ({ model, score })));
    const [modelHead, ...models] = jatsTable(body, 'Tab2', 28, 6);
    const [objectiveHead, ...objective] = jatsTable(body, 'Tab4', 28, 7);
    const [groupHead, measureHead, ...subjective] = jatsTable(body, 'Tab5', 29, 12);
    if (modelHead.join('|') !== 'Model|#Params|#Tokens|Window Size|Open|Access' ||
        objectiveHead.join('|') !== '#Params|Model|SMC(4)|SMC(5)|MMC|JU|MT' ||
        groupHead.slice(2).join() !== 'TM,TM,TM,TM,TM,SQ,SQ,SQ,SQ,SQ' ||
        measureHead.slice(2).join().replaceAll(' ', '') !== 'Bleu,R-1,R-2,R-L,chrF,Bleu,R-1,R-2,R-L,chrF' ||
        !body.includes('41597_2025_4613_Fig6_HTML.jpg')) throw new Error('Astro-QA paper layout changed');
    const [heading, ...study] = jatsTable(body, 'Tab6', 11, 11);
    if (heading.join('|') !== ['System Prompt', 'Model', ...tests].join('|') ||
        study.slice(0, 5).some(r => r[0] !== 'Default') ||
        study.slice(5).some(r => r[0] !== study[5][0] || !r[0].includes('expert in astronomy'))) {
      throw new Error('Changed Astro-QA prompt study');
    }
    const byModel = new Map<string, Record<string, number>>();
    // InternLM and InternLM2 are different labels. Do not infer equivalence.
    for (const group of [0, 1]) {
      const seen = new Set<string>();
      for (const [, model, ...values] of study.slice(group * 5, group * 5 + 5)) {
        if (seen.has(model)) throw new Error('Repeated Astro-QA prompt model');
        seen.add(model);
        if (model === 'InternLM-7B' || model === 'InternLM-20B') continue;
        if (!models.some(m => m[0] === model && m[5] === 'Weights') || (group === 1) !== byModel.has(model)) {
          throw new Error('Unmatched Astro-QA prompt entry');
        }
        const extras = byModel.get(model) ?? {};
        values.forEach((v, i) => { extras[studyKey(group, i)] = publishedNumber(v); });
        byModel.set(model, extras);
      }
      if (byModel.size !== 3 || !seen.has('InternLM-7B') || !seen.has('InternLM-20B')) {
        throw new Error('Review Astro-QA local model labels');
      }
    }
    const clean = (name: string) => name.replace(/ \((14|47|141|236)B\)$/, '');
    return checked(rows.map(({ model, score }): LeaderboardRow => {
      const j = models.findIndex(c => c[0] === model);
      if (j < 0 || clean(subjective[j][1]) !== model ||
          clean(objective[j][1]) !== (model === 'Qwen1.5-110B' ? 'Qwen-110B' : model)) {
        throw new Error('Astro-QA model mismatch for ' + model);
      }
      const [, params, tokenCount, context, open, access] = models[j];
      if (!/^\d+K$/.test(context) || !/^[✓✕]$/.test(open) || !/^(API|Weights)$/.test(access)) {
        throw new Error('Unexpected model metadata for ' + model);
      }
      const metrics: Record<string, number> = { contextK: Number(context.slice(0, -1)), ...byModel.get(model) };
      if (tokenCount !== '—') {
        const m = /^(> )?([\d.]+)([BT])$/.exec(tokenCount);
        if (!m) throw new Error('Bad Astro-QA training token count');
        metrics[m[1] ? 'pretrainFloorB' : 'pretrainB'] = publishedNumber(m[2]) * (m[3] === 'T' ? 1000 : 1);
      }
      const values = [...objective[j].slice(2), ...subjective[j].slice(2)];
      Object.keys(parts).forEach((key, i) => {
        const percent = ['smc4', 'smc5', 'ju', 'mt'].includes(key);
        metrics[key] = percent ? Math.round(publishedNumber(values[i], 1) * 10000) / 100 : publishedNumber(values[i]);
      });
      return { model: /^(GLM-4|Qwen-MAX|GeMini-Pro)$/.test(model) ? model + ' (snapshot unspecified)' : guardW4Snapshot(model),
        score, open: open === '✓', metrics, trials: 5,
        ...(params === '—' ? {} : { params: publishedNumber(params.replace(/B$/, '')) }),
        setting: 'Zero-shot, best of 5, ' + access + ', temperature 0.7–0.85, top-p 0.8, top-k 50, repetition penalty 1' };
    }), 27);
  },
};
export default board;
