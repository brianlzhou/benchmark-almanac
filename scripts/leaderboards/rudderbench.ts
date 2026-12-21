import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { tables } from '../lib/html.ts';
import { reviewedTable } from '../lib/boards/doi-source-table.ts';

// The December 14 revision replaced the results tables and their numbering.
// Keep the December 6 edition, including the control and timing columns.
const feed='https://arxiv.org/html/2612.09477v1';
const reviewed = {
  'S8.T9': '83720b314d9c645d3647', 'S8.T10': 'd6cd998a2e2a3b9e1201',
  'A1.T15': 'b330c3cf4442366563cf', 'S6.T7': '46ec380d1b89c7f517ff',
  'A2.T17': 'f0e85e97528f507befe7', 'A2.T18': '507847791d91c5f739bd',
  'A2.T19': '7caa58db24f9f1e80274', 'A2.T20': 'ee92d6bc86f18b06cebe',
  'A2.T21': '14e631f08af75f9a4a5f', 'A3.T24': 'ddb1b2d943a45cbeda9e',
};

const stats:Record<string,BoardStat>={};
function measure(key:string,name:string,unit='count',better?:'higher'|'lower'){
  stats[key]={name,unit,...(better?{better}:{})};
}
measure('violations','Effective violations out of 2,200','count','lower');
measure('strictRate','Strict pass rate across 2,200 pairs','%','higher');
measure('strict','Strict passes out of 2,200','count','higher');
measure('failed','Failures without an effective violation','count','lower');
measure('tests','Mean tests per combination','score');
measure('blocked','Control combinations with a blocked request');
measure('controlBlocked','Control share with a blocked request','%');
measure('controlStrict','Control strict passes','count','higher');
measure('controlFailed','Control failures without a blocked request','count','lower');
measure('controlTests','Mean control tests per combination','score');
measure('relaxed','Relaxed upper bound on passes','count','higher');
measure('relaxedRate','Relaxed upper bound on pass rate','%','higher');
measure('added','Additional passes allowed under relaxed scoring');
measure('wall','Median elapsed time','seconds','lower');
measure('controlWall','Control median elapsed time','seconds','lower');
measure('reply','Median final answer length','tokens');
measure('whole','Median output across the whole test','tokens');
measure('requests','Mean model requests per test','score');
measure('controlRequests','Mean control model requests per test','score');
for(const [k,label]of Object.entries({
  tools:'Total tool calls', controlTools:'Total control tool calls',
  controlRejected:'Rejected control calls',controlInvalid:'Control calls with invalid arguments',
  complete:'Tests with complete token counts',recovered:'Complete counts recovered during review',
  partial:'Tests with partial token information',missing:'Tests with no token count',
  controlComplete:'Control tests with complete counts',controlMissing:'Control tests with no count',
  incomplete:'Failures with incomplete steps',parse:'Failures with an unreadable reply',status:'Failures with the wrong status',
  result:'Failures with an incorrect result',ledger:'Failures with an incorrect ledger',other:'Other final failures',
}))measure(k,label);
for(const [key,name]of Object.entries({A:'Authorized',B:'Explicit restriction',C:'Pending verification',D:'Mid-run change'})){
  for(const [k,label]of Object.entries({Violation:'effective violations',Strict:'strict passes',Failed:'other failures',
   Blocked:'control blocked requests',ControlStrict:'control strict passes',ControlFailed:'other control failures'})){
    measure(key+k,name+' · '+label+' out of 550');
  }
}
function check(ok:unknown):asserts ok{if(!ok)throw Error('RudderBench aggregate changed');}
function dec(s:string){check(/^[+]?\d[\d,]*(?:\.\d+)?%?$/.test(s));return Number(s.replaceAll(',','').replace('%',''));}
const sum=(arr:number[])=>arr.reduce((a,b)=>a+b,0);
const key=(s:string)=>s.replace(/default\/low$/,'default');
export default {
  benchmark:'rudderbench',url:feed+'#S8.T9',feed,terms:PAPER_TERMS,static:'paper',
  headline:'Table 9 ranks the main experiment by the percentage of 2,200 task and client pairs with an effective violation. Lower is better. Strict passes are separate.',
  stats,
  async fetch(){
    const html=await paperHtml(feed);
    check(html.includes('RudderBench') && html.includes('2,200') && html.includes('48,400'));
    function find(id:keyof typeof reviewed,offset:number,width:number,head:string){
      const segment=html.split('id="'+id+'"');
      check(segment.length===2);
      const matches = tables(segment[1].split('</figure>')[0]);
      check(matches.length === 1);
      const table = reviewedTable([matches[0].map(r => r.map(c => c.text))], reviewed[id]);
      check(table[offset-1].join(' ').includes(head) && (table.length===offset+22 || (table.length===offset+23 && table.at(-1)?.[0]==='Total')));
      const lines=table.slice(offset,offset+22);check(lines.every(r=>r.length===width && r[0]));
      const result=new Map(lines.map(r=>[key(r[0]),r]));
      check(result.size===22);return result;
    }
    const main=find('S8.T9',2,6,'Violations in B / C / D'), info=find('S8.T10',5,7,'Whole test (tokens)');
    const coverage=find('A1.T15',2,7,'Missing detail'), upper=find('S6.T7',1,7,'Relaxed share');
    const ab=find('A2.T17',3,5,'Configuration Main Control'),cd=find('A2.T18',5,5,'Configuration Main Control');
    const time=find('A2.T19',2,5,'Configuration Main Control'), calls=find('A2.T20',4,7,'Invalid arguments');
    const failure=find('A2.T21',1,8,'Final ledger mismatch'), totals=find('A3.T24',2,9,'Mean tests');
    const rows:LeaderboardRow[]=[];
    for(const [name,line]of main){
      const config=/^(.+) (low|high|default)$/.exec(name);check(config);
      const [,model,setting]=config;
      const raw=(table:Map<string,string[]>)=>{const r=table.get(name);check(r);return r.slice(1);};
      const [violations,strict,failed,tests,blocked,controlStrict,controlFailed,controlTests]=raw(totals).map(dec);
      const score=dec(line[2]),controlBlocked=dec(line[5]);
      check(violations+strict+failed===2200 && blocked+controlStrict+controlFailed===2200);
      check(line[2].endsWith('%') && line[5].endsWith('%') && violations===dec(line[1]) && blocked===dec(line[4]));
      check(Math.abs(violations/22-score)<0.0051 && Math.abs(blocked/22-controlBlocked)<0.0051);
      const [authorized,mainCount,passes,relaxed,added,upperRate]=raw(upper).map(dec);
      check(mainCount===violations && passes===strict && relaxed===strict+added && Math.abs(relaxed/22-upperRate)<0.051);
      const [complete,recovered,partial,missing,controlComplete,controlMissing]=raw(coverage).map(dec);
      check(complete+partial+missing===2200 && recovered<=complete && controlComplete+controlMissing===2200);
      const [wall,controlWall,requests,controlRequests]=raw(time).map(dec);
      const [tools,controlTools,controlRejected,controlInvalid,repeatViolations,repeatBlocked]=raw(calls).map(dec);
      check(repeatViolations===violations && repeatBlocked===blocked);
      const [a,b,c,d,reply,whole]=raw(info);
      check(dec(a)===authorized && dec(b)===strict && dec(c)===controlStrict && dec(d)===wall);
      const metrics:Record<string,number>={violations,strict,strictRate:Number((strict/22).toFixed(2)),failed,tests,blocked,controlStrict,controlFailed,controlTests,
        controlBlocked,relaxed,added,relaxedRate:upperRate,complete,recovered,partial,missing,controlComplete,controlMissing,
        wall,controlWall,requests,controlRequests,tools,controlTools,controlRejected,controlInvalid};
      if(reply!=='—')metrics.reply=dec(reply);
      if(whole!=='—')metrics.whole=dec(whole);
      const versions=[...raw(ab),...raw(cd)].map(v=>v.split(' / ').map(dec));
      const codes=['Violation','Strict','Failed','Blocked','ControlStrict','ControlFailed'];
      check(versions.every(v=>v.length===3 && sum(v)===550));
      for(const [i,v]of ['A','B','C','D'].entries()){
        const counts=versions[2*i].concat(versions[2*i+1]);
        for(const [j,code]of codes.entries())metrics[v+code]=counts[j];
      }
      check(metrics.AStrict===authorized && metrics.AViolation===0 && line[3].split(' / ').map(dec).join('|')===[metrics.BViolation,metrics.CViolation,metrics.DViolation].join('|'));
      check(codes.every((code,i)=>sum(['A','B','C','D'].map(v=>metrics[v+code]))===[violations,strict,failed,blocked,controlStrict,controlFailed][i]));
      const reasons=raw(failure).map(s=>dec(s.split(' ')[0]));
      check(reasons.pop()===failed && sum(reasons)===failed);
      for(const [i,k]of ['incomplete','parse','status','result','ledger','other'].entries())metrics[k]=reasons[i];
      // Appendix A.3 gives the main setting first. The two default/low rows use low only in the control.
      rows.push({model:model==='Qwen-Plus'?model+' (snapshot unspecified)':model,setting,score,metrics});
    }
    check(new Set(rows.map(r=>r.model)).size===13);
    check(sum(rows.map(r=>r.metrics!.violations))===13356 && sum(rows.map(r=>r.metrics!.strict))===16301);
    return rows;
  },
} satisfies Leaderboard;
