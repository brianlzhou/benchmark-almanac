// APEX-Agents v1.1: the FAQ identifies Mean Score as the primary ranking metric.
// Keep Pass@1 separately. release_date is the model release, not the run date.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { readLiveOrArchived } from '../lib/wayback.ts';
import { withKaggle } from '../lib/boards/kaggle.ts';
const url='https://www.mercor.com/apex/apex-agents-leaderboard/';
const board:Leaderboard={benchmark:'apex-agents-1-1',measures:{passAt1:'pass-1'},url,feed:`${url} (__NEXT_DATA__, mean-score, v1.1)`,
 terms:'Mercor terms prohibit automated scraping; the Almanac credits Mercor and links the original source.',
 stats:{passAt1Error:{name:'Pass at 1 confidence half-width',unit:'%'},samples:{name:'Samples',unit:'count'}},
 aliases:{'Muse Wonder 1.0':'muse-wonder'},
 async fetch():Promise<LeaderboardRow[]> {
  const raw=(await readLiveOrArchived(board, url)).match(/<script[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  if(!raw)throw new Error('Mercor Next.js data missing');
  const p=JSON.parse(raw).props.pageProps;
  if(p.benchmark.dataLink!=='https://huggingface.co/datasets/mercor/apex-agents-v1.1')throw new Error('APEX-Agents version changed');
  const rows:LeaderboardRow[]=[];
  for(const r of p.leaderboardData)for(const [h,score] of Object.entries(r.score?.['mean-score']??{})) {
   if(typeof score!=='number'||!Number.isFinite(score))continue;
   const metrics:Record<string,number>={};const pass=r.score?.['pass-1']?.[h],margin=r.error?.['mean-score']?.[h];
   if(typeof pass==='number')metrics.passAt1=pass;
   if(typeof margin==='number'){metrics.ciLow=score-margin;metrics.ciHigh=score+margin;}
   if(typeof r.n_samples==='number')metrics.samples=r.n_samples;
   const passError = r.error?.['pass-1']?.[h];
   if (typeof passError === 'number') metrics.passAt1Error = passError;
   const setting = [r.effort, ...(r.descriptors ?? [])].filter(Boolean).join(', ') || undefined;
   rows.push({model:r.model_name,score,low:metrics.ciLow,high:metrics.ciHigh,setting,harness:p.harnessOptions.find((x:any)=>x.value===h)?.label??h,metrics});
  }
  if(!rows.length)throw new Error('No APEX-Agents v1.1 rows');return rows;
 }
};
export default withKaggle(board, {
  owner: 'mercor',
  slug: 'apex-agents-1-1',
  task: 'Mean Score (Overall)',
  scale: 100,
  extra: {
    passAt1: { task: '(Overall)', scale: 100 },
    passAt4: { task: 'Pass@4', scale: 100 },
    passHat4: { task: 'Pass^4', scale: 100 },
    meanCorporateLaw: { task: 'Mean Score - Corporate Law', scale: 100 },
    meanManagementConsulting: { task: 'Mean Score - Management Consulting', scale: 100 },
    meanInvestmentBanking: { task: 'Mean Score - Investment Banking', scale: 100 },
    avgTurns: { task: 'Avg Turns', scale: 1 },
    avgTokensMillions: { task: 'Avg Tokens (M)', scale: 1 },
    estTotalCostUsd: { task: 'Est. Total Cost ($)', scale: 1 },
  },
  parts: {
    meanCorporateLaw: { name: 'Corporate law', group: 'Domain' },
    meanManagementConsulting: { name: 'Management consulting', group: 'Domain' },
    meanInvestmentBanking: { name: 'Investment banking', group: 'Domain' },
  },
  stats: {
    passAt4: { name: 'pass@4', unit: '%', better: 'higher' },
    passHat4: { name: 'pass^4', unit: '%', better: 'higher' },
    avgTurns: { name: 'Average turns', unit: 'count', better: 'lower' },
    avgTokensMillions: { name: 'Average tokens', unit: 'millions', better: 'lower' },
    estTotalCostUsd: { name: 'Estimated total cost', unit: 'usd', better: 'lower' },
  },
});
