// OpenCLIP publishes one direct score per checkpoint in the Dollar Street
// column. DataComp's tasklist.yml uses acc_top5_wg. Its fairness_eval.py
// groups all test predictions by income_ds before WILDS takes the minimum.
import type { Leaderboard } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://raw.githubusercontent.com/mlfoundations/open_clip/main/docs/openclip_results.csv';
const board: Leaderboard = {
  benchmark:'dollar-street',feed,url:'https://github.com/mlfoundations/open_clip/blob/main/docs/openclip_results.csv',host:'OpenCLIP',
  terms:'OpenCLIP publishes the zero-shot table in its public repository under the OpenCLIP license at https://github.com/mlfoundations/open_clip/blob/main/LICENSE.',
  headline:'OpenCLIP’s zero-shot Dollar Street score in percent. The DataComp protocol takes the lowest top-5 accuracy across income groups on the test set.',
  aliases:{
    'ViT-SO400M-14-SigLIP-384 (webli)':'siglip-so400m-patch14-384',
    'ViT-B-32 (openai)':'clip-vit-b-32',
    'ViT-L-14 (openai)':'clip-vit-large-patch14',
    'ViT-L-14-336 (openai)':'clip-vit-l-14-336',
  },
  stats:{billionFlops:{name:'FLOPs',unit:'billions',note:'Floating-point operations in billions.'}},
  async fetch() {
    const data = parseCsv(await fetchText(feed));
    const fields = ['name','pretrained','Dollar Street','params (M)','FLOPs (B)','Average perf. on 38 datasets'];
    if (!data[0] || fields.some(k => !Object.hasOwn(data[0],k))) throw new Error('Review OpenCLIP evaluation fields');
    // The release that introduced this table always defaulted to QuickGELU
    // for OpenAI weights. Three pairs differ only in their name. Other
    // pretraining tags have real activation differences and remain separate.
    const repeats = new Set(['ViT-B-32','RN101','RN50']);
    const rows = data.flatMap(r => {
      const fraction = r['Dollar Street'];
      const params = r['params (M)'], flops = r['FLOPs (B)'];
      if (!r.name || !r.pretrained || !/^(?:0\.\d+|1\.0+)$/.test(fraction) ||
          ![params,flops].every(v => /^\d+(?:\.\d+)?$/.test(v) && +v > 0)) {
        throw new Error('Review OpenCLIP Dollar Street result');
      }
      const plain = r.name.replace(/-quickgelu$/,'');
      if (r.pretrained === 'openai' && repeats.has(plain) && plain !== r.name) {
        const base = data.find(x => x.name === plain && x.pretrained === 'openai');
        if (!base || Object.keys(r).some(k => k !== 'name' && r[k] !== base[k])) throw new Error('Review OpenCLIP activation variants');
        return [];
      }
      return [{model:r.name + ' (' + r.pretrained + ')',
        setting:r.pretrained === 'openai' && repeats.has(plain) ? 'Zero-shot, QuickGELU' : 'Zero-shot',
        score:Number(fraction + 'e2'), params:Number(params + 'e-3'), metrics:{billionFlops:+flops}}];
    });
    return checked(rows,118);
  },
};
export default board;
