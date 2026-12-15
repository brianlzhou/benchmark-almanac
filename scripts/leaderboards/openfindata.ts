// The CFBenchmark release covers all six OpenFinData modules. The smaller
// nine-task OpenCompass example omits the three judged modules.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const raw = 'https://raw.githubusercontent.com/TongjiFinLab/';
const project = 'https://github.com/TongjiFinLab/';
const feed = raw + 'CFBenchmark/HEAD/README.md';
const previous = '011c31f13ba1d9619dd6df000ac15e5542b01127';
const extra = raw + 'CFGPT/HEAD/README.md';
const archive = raw + 'CFBenchmark/' + previous + '/README.md';
const parts = {knowledge:'Knowledge',calculation:'Calculation',explanation:'Explanation',
  identification:'Identification',analysis:'Analysis',compliance:'Compliance'};
function table(doc:string, title:string, size:number) {
  const block = doc.replace(/\r\n/g,'\n').split('\n## ' + title + '\n')[1]?.split('\n#')[0] ?? '';
  const tables = markdownTables(block);
  if (tables.length !== 1 || tables[0].length !== size + 1 ||
      tables[0][0].join('|') !== 'Model|Size|Knowledge|Caluation|Explanation|Identification|Analysis|Compliance|Average') {
    throw new Error('Review the OpenFinData results section');
  }
  return tables[0].slice(1);
}
function result([name,size,...values]:string[], source?:string): LeaderboardRow {
  if (!name || !/^(?:-|\d+B)$/.test(size) || values.length !== 7 ||
      !values.every(v => /^\d+\.\d$/.test(v) && +v <= 100)) throw new Error('Invalid OpenFinData fields');
  const metrics = Object.fromEntries(Object.keys(parts).map((k,i) => [k,+values[i]]));
  const score = +values[6];
  // Verify that independently rounded components can yield the printed
  // Average. Use the actual published column for every score.
  if (Math.abs(Object.values(metrics).reduce((a,b) => a+b,0) / 6 - score) > 0.10001) {
    throw new Error('Review inconsistent OpenFinData result for ' + name);
  }
  const model = name === 'GPT-4' ? 'GPT-4 (snapshot unspecified)' : name;
  return {model,score,metrics,...(size === '-' ? {} : {params:parseInt(size)}),
    setting:source === 'archive' ? 'CFBenchmark, Wenxin Yiyan judge' :
      source === 'cfgpt' ? 'CFBenchmark, ERNIE judge' : 'CFBenchmark, ERNIE-Bot-4 judge',
    ...(source ? {source} : {})};
}
const board: Leaderboard = {
  benchmark:'openfindata',feed,url:project + 'CFBenchmark#cfbenchmark-openfindata-1',host:'TongjiFinLab',
  terms:'TongjiFinLab publishes the six-module OpenFinData results and scoring code in its public CFBenchmark repository.',
  headline:'Published average across the six OpenFinData modules. CFBenchmark uses accuracy and extraction checks, with an ERNIE judge for explanation, analysis and compliance.',
  sources:{
    cfgpt:{name:'TongjiFinLab CFGPT',url:project+'CFGPT#openfindata',feed:extra,
      terms:'TongjiFinLab publishes the additional OpenFinData model results in the public CFGPT README.'},
    archive:{name:'CFBenchmark archive',url:project+'CFBenchmark/blob/'+previous+'/README.md#openfindata-1',feed:archive,
      terms:'The authors’ public CFBenchmark history includes an earlier 13B CFGPT-2 result.'},
  },
  aliases:{'Qwen-Chat-14B':'qwen-14b','GLM4-9B-Chat':'glm-4-9b-chat','Qwen1.5-Chat-7B':'qwen1-5-7b-chat'},
  parts,
  async fetch() {
    const doc = await fetchText(feed);
    const current = table(doc,'CFBenchmark-OpenFinData',15);
    const comparison = table(await fetchText(extra),'OpenFinData',12);
    const original = await fetchText(archive);
    const prior = table(original,'OpenFinData',9);
    if (!doc.includes('we exploit the ERNIE-Bot-4') || !original.includes('utilizes Wenxin Yiyan')) {
      throw new Error('Review OpenFinData judging protocol');
    }
    // The GPT-3.5 Average differs from its six fields by over five points.
    // Leave it out until the authors resolve the discrepancy.
    if (current[0].join('|') !== 'GPT-3.5|-|77.2|68.8|81.9|76.3|75.1|35.8|63.9') {
      throw new Error('Recheck the disputed GPT-3.5 row');
    }
    const unique = new Map(current.slice(1).map(r => [r[0],r]));
    const rows = [...unique.values()].map(r => result(r));
    for (const [section,source] of [[comparison,'cfgpt'],[prior,'archive']] as const) {
      for (const r of section) {
        // The two unqualified InternLM2 labels became Chat in the next
        // CFBenchmark revision, with all seven scores and size unchanged.
        const name = /^InternLM2-(7|20)B$/.test(r[0]) ? r[0] + '-Chat' : r[0];
        const repeat = unique.get(name);
        if (repeat) {
          if (r.slice(1).join('|') !== repeat.slice(1).join('|')) throw new Error('Conflicting OpenFinData rows');
          continue;
        }
        unique.set(name,r);
        rows.push(result(r,source));
      }
    }
    if (rows.length !== 19) throw new Error('Review OpenFinData table overlap');
    return rows;
  },
};
export default board;
