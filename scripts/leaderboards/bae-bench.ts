import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/SeleiXi/BAE/main/README.md';
const header = '| Evaluator | Spearman ↑ | Pearson ↑ | MAE ↓ | Score acc. (%) ↑ |';
const groups = ['Regression-based', 'Error-based', 'LLM-based', 'LLMs with BAE-Rubric in the prompt', 'BAE-Series'];

function numeric(s: string, min: number, max: number) {
  const n = Number(s);
  if (!/^-?\d*\.\d+$/.test(s) || n < min || n > max) throw Error('Invalid BAE-Bench metric');
  return n;
}

export default {
  benchmark: 'bae-bench',
  url: 'https://github.com/SeleiXi/BAE#results',
  feed,
  static: 'paper',
  terms: 'The BAE authors publish aggregate test results in their project README.',
  headline: 'Spearman correlation with blind human grades across 505 English-to-Chinese translations.',
  harnesses:'system',
  parts:{pair45:{name:'Grade 4 vs. 5 agreement',unit:'%',better:'higher'}},
  stats: {
    pearson: {name:'Pearson correlation', unit:'score', better:'higher'},
    mae: {name:'Mean absolute error', unit:'score', better:'lower'},
    accuracy: {name:'Exact agreement on a 1–5 scale', unit:'%', better:'higher'},
  },
  async fetch() {
    const text = (await fetchText(feed)).replace(/\r/g,'');
    const chunks = text.split(header);
    if (chunks.length !== 2 || !chunks[0].endsWith('each column.\n\n') || !chunks[0].includes('505-item test set')) throw Error('BAE-Bench header changed');
    const lines = chunks[1].trim().split('\n\n')[0].split('\n');
    if (!/^\|(?:[-:]+\|){5}$/.test(lines.shift() ?? '')) throw Error('BAE-Bench column count changed');
    const rows: LeaderboardRow[] = [];
    let group = -1;
    const seen = new Set<string>();
    for (const line of lines) {
      const fields = line.split('|').map(s => s.trim().replaceAll('*', ''));
      const [, name, s, p, e, a] = fields;
      if (fields.length !== 7 || fields[0] || fields[6] || !name) throw Error('Invalid BAE-Bench row');
      if (!s && !p && !e && !a && name === groups[group+1]) { group++; continue; }
      const rubric = name.endsWith(' + BAE-Rubric');
      if (group < 0 || seen.has(name) || rubric !== (group === 3) || (a === '–') !== (group < 2)) throw Error('Invalid BAE-Bench group');
      seen.add(name);
      const metrics: Record<string,number> = {pearson:numeric(p,-1,1), mae:numeric(e,0,4)};
      if (a !== '–') metrics.accuracy = numeric(a,0,100);
      const model = name.replace(/ \+ BAE-Rubric$/, '');
      // arXiv:2612.15964v1 Table 9 identifies Qwen3.5-9B as the backbone
      // of all four error-based evaluators. Credit each evaluator separately.
      if(group===1) {
        if (!['GEMBA-MQM','Rubric-MQM','EAPrompt','AutoMQM'].includes(model)) throw Error('Unknown BAE-Bench system');
        rows.push({model:'Qwen3.5-9B', harness:model, score:numeric(s,-1,1), metrics});
      } else {
        // Table 4 reports an additional BAE-Bench subset for these named evaluations.
        if (model==='Qwen3.5-9B') metrics.pair45=rubric?49.5:42.6;
        if (model==='BAE-9B') metrics.pair45=61.4;
        rows.push({model,score:numeric(s,-1,1),metrics,...(rubric?{setting:'BAE-Rubric in prompt'}:{})});
      }
    }
    if (rows.length !== 16 || group !== 4) throw Error('BAE-Bench paper table changed');
    // Table 4's separately trained SFT-only model is distinct from the final
    // BAE-9B in Table 3. Keep only its BAE-Bench columns.
    for (const [name,score] of [['Qwen3.5-9B',0.666],['Qwen3.5-9B + BAE-Rubric',0.683],['BAE-9B',0.776]] as const) {
      if (!seen.has(name) || !rows.some(r=>r.score===score && r.metrics?.pair45!==undefined)) throw Error('BAE-Bench paper mismatch');
    }
    rows.push({model:'BAE-9B (SFT)',score:0.776,metrics:{pearson:0.764,mae:0.621,accuracy:53.1,pair45:61.4}});
    return rows;
  },
} satisfies Leaderboard;
