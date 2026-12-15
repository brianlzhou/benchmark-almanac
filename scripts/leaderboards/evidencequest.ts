import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/Polygl0t/EvidenceQuest/main/leaderboard/README.md';
const definitions = [
  ['Pass@3 Local', 'Model|Answer accuracy|Answer accuracy SE|Pass@3|Pass@3 SE|Tasks solved (≥ 1)|Max steps|Avg tokens'],
  ['Pass@1 Live', 'Model|Answer accuracy|Answer accuracy SE|Max steps|Avg tokens'],
  ['Closed Book', 'Model|Answer accuracy|Answer accuracy SE|Max steps|Avg tokens'],
  ['Pass@1 Local — Think ON vs. OFF', 'Model|Think OFF accuracy|Think ON accuracy|Δ accuracy|Think OFF max steps|Think ON max steps|Think OFF avg tokens|Think ON avg tokens'],
];
function percent(s: string) {
  if (!/^\d+\.\d{2}%$/.test(s) || parseFloat(s) > 100) throw Error('Invalid EvidenceQuest percentage');
  return parseFloat(s);
}
function integer(s: string) {
  if (!/^(?:\d{1,3}(?:,\d{3})+|\d+)$/.test(s)) throw Error('Invalid EvidenceQuest count');
  return Number(s.replaceAll(',', ''));
}
function cells(line:string) {
  if (!line.startsWith('|') || !line.endsWith('|')) throw Error('Invalid EvidenceQuest table');
  return line.slice(1,-1).split('|').map(v=>v.trim());
}
const alternatives:Record<string,[string,string]> = {
  'Pass@1 Live':['live','Live web'],
  'Closed Book':['closed','Closed book'],
  'Pass@1 Local, thinking off':['off','Local without thinking'],
  'Pass@1 Local, thinking on':['on','Local with thinking'],
};
const alternateStats:Record<string,BoardStat> = {};
for (const [key,title] of Object.values(alternatives)) {
  alternateStats[key+'Accuracy']={name:title+' · one-attempt accuracy',unit:'%',better:'higher',note:'The authors caution that live and local scores are not comparable.'};
  alternateStats[key+'Exhausted']={name:title+' · attempts at the step limit',unit:'%',better:'lower'};
  alternateStats[key+'Tokens']={name:title+' · mean total tokens per attempt',unit:'tokens',better:'lower'};
}
export default {
  benchmark: 'evidencequest',
  url: 'https://github.com/Polygl0t/EvidenceQuest/blob/main/leaderboard/README.md',
  feed,
  terms: 'The EvidenceQuest project publishes aggregate model results in its public leaderboard README.',
  headline: 'Mean answer accuracy across 120 tasks. The main local setting averages three attempts. Pass@3 counts a task solved at least once.',
  stats: {
    ...alternateStats,
    pass3: {name:'Pass@3', unit:'%', better:'higher'},
    solved: {name:'Tasks solved at least once', unit:'count', better:'higher'},
    exhausted: {name:'Attempts reaching the step limit', unit:'%', better:'lower'},
    totalTokens: {name:'Mean input and output tokens per attempt', unit:'tokens', better:'lower'},
    thinkingChange: {name:'Accuracy change with thinking enabled', unit:'%', better:'higher', note:'Difference in percentage points from the paired run with thinking disabled.'},
  },
  exactMetrics: ['answerSe','pass3Se','totalTokens','thinkingChange', ...Object.keys(alternateStats)],
  async fetch() {
    const source = (await fetchText(feed)).replace(/\r/g,'');
    const sections = source.split(/^## /m).slice(1);
    if (sections.length !== definitions.length || !source.includes('same 120 tasks') || !source.includes('Three tries per task')) throw Error('EvidenceQuest tasks or settings changed');
    const rows: LeaderboardRow[] = [];
    for (const [index, section] of sections.entries()) {
      const [label, fields] = definitions[index];
      const lines = section.split('\n').filter(s=>s.startsWith('|'));
      if (!section.startsWith(label + '\n') || lines.length < 3 || cells(lines[0]).join('|') !== fields || cells(lines[1]).length !== fields.split('|').length) throw Error('EvidenceQuest header changed');
      const seen = new Set<string>();
      for (const line of lines.slice(2)) {
        const r = cells(line), model = r[0];
        if (!model || seen.has(model) || r.length !== fields.split('|').length) throw Error('Invalid EvidenceQuest row');
        seen.add(model);
        const add = (score:number, setting:string, answerSe:number, limit:string, tokens:string, extra:Record<string,number>) => {
          const totalTokens = integer(tokens);
          if (!totalTokens) throw Error('Missing EvidenceQuest token count');
          rows.push({model, setting, score, trials:index===0 ? 3 : 1, metrics:{answerSe, exhausted:percent(limit), totalTokens, ...extra}});
        };
        if (index === 0) {
          const score = percent(r[1]), pass3 = percent(r[3]), solved = integer(r[5]);
          if (score > pass3 || Math.abs(pass3 - 100 * solved / 120) > .0051) throw Error('EvidenceQuest task count mismatch');
          add(score, label, percent(r[2]), r[6], r[7], {pass3, pass3Se:percent(r[4]), solved});
        } else if (index < 3) {
          add(percent(r[1]), label, percent(r[2]), r[3], r[4], {});
        } else {
          const values=[r[1],r[2]].map(s=>s.split(' ± ').map(percent));
          if (values.some(v=>v.length!==2)) throw Error('Invalid accuracy and standard error pair');
          const [[off,offSe],[on,onSe]] = values;
          if (!/^[+-]?\d+\.\d{2} pp$/.test(r[3]) || !Number.isFinite(offSe+onSe) || Math.abs(on-off-parseFloat(r[3])) > .011) throw Error('EvidenceQuest thinking comparison mismatch');
          add(off, 'Pass@1 Local, thinking off', offSe, r[4], r[6], {});
          add(on, 'Pass@1 Local, thinking on', onSe, r[5], r[7], {thinkingChange:parseFloat(r[3])});
        }
      }
    }
    // The authors explicitly separate live and local scores. Keep only the main
    // three-attempt local result eligible for the model's headline on this board.
    const primary=new Map(rows.filter(r=>r.setting==='Pass@3 Local').map(r=>[r.model,r]));
    if (primary.size<26 || !source.includes('**Main result.**')) throw Error('EvidenceQuest main results missing');
    for(const r of rows) {
      if (r.setting==='Pass@3 Local') continue;
      const p=primary.get(r.model);
      if (!p) continue;
      const [key]=alternatives[r.setting!], metrics=p.metrics!, other=r.metrics!;
      metrics[key+'Accuracy']=r.score;
      metrics[key+'AccuracySe']=other.answerSe;
      metrics[key+'Exhausted']=other.exhausted;
      metrics[key+'Tokens']=other.totalTokens;
      if(key==='on') metrics.thinkingChange=other.thinkingChange;
    }
    return [...primary.values()];
  },
} satisfies Leaderboard;
