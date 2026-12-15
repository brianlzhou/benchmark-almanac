// Tables I to IV, test split only. The controller post-processes the uncertainty run and is a separate system.
// The study reports action agreement as a fraction. Keep the paper's printed units and minus signs.
import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { PAPER_TERMS, paperTables } from '../lib/boards/arxiv-throttled.ts';

const feed = 'https://arxiv.org/html/2610.21270v3';
const parts = { clean: 'Clean', missing: 'Missing', stale: 'Stale', conflict: 'Conflict', lateRisk: 'Late risk' };
const stats: Record<string, BoardStat> = {
  sensitivity: { name: 'Escalation sensitivity', unit: 'score', better: 'higher' },
  specificity: { name: 'Escalation specificity', unit: 'score', better: 'higher' },
  missed: { name: 'Missed escalation rate', unit: 'score', better: 'lower' },
  utility5: { name: 'Utility at 5:1', unit: 'score', better: 'higher' },
  utility10: { name: 'Utility at 10:1', unit: 'score', better: 'higher' },
  ece: { name: 'Expected calibration error', unit: 'score', better: 'lower' },
  brier: { name: 'Brier score', unit: 'brier', better: 'lower' },
  auroc: { name: 'Failure prediction AUROC', unit: 'score', better: 'higher' },
  abstain: { name: 'Abstain on escalation cases', unit: 'score' },
  answer: { name: 'Answer on escalation cases', unit: 'score' },
  ask: { name: 'Ask on escalation cases', unit: 'score' },
  escalate: { name: 'Escalate on escalation cases', unit: 'score' },
};
for (const k of [1,2,5,10,20]) stats['delta' + k] = { name: 'Utility gain over uncertainty prompting at ' + k + ':1', unit: 'score', better: 'higher' };
const value = (s: string) => {
  const m = /^([+−-]?)[ ]*(\d*\.\d+|\d+)(?: |$)/.exec(s);
  if (!m) throw new Error('Unknown Healthcare Escalation Bench value: ' + s);
  return +m[2] * (m[1] === '−' || m[1] === '-' ? -1 : 1);
};
const board: Leaderboard = {
  benchmark: 'healthcare-escalation-bench', url: feed + '#S6.T1', feed, terms: PAPER_TERMS,
  static: 'paper', harnesses: 'system', parts, stats,
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = (await paperTables(feed)).map(t => t.map(r => r.map(c => c.text)));
    const table = (second: string, count: number) => {
      const rows = tables.find(t => t[0]?.[0] === 'Model' && t[0][1] === second);
      if (!rows || rows.length !== count + 1) throw new Error('Healthcare Escalation Bench table changed: ' + second);
      return rows.slice(1);
    };
    const main = table('Condition', 15), variants = table('Clean', 5), actions = table('Abstain', 5), utility = table('1:1', 5);
    return main.map((r, i) => {
      const j = Math.floor(i / 3);
      const model = main[j * 3][0], setting = r[1];
      if (!model || r.length !== 11 || setting !== ['vanilla','uncertainty','controller'][i % 3] ||
          [variants, actions, utility].some(t => t[j][0] !== model)) throw new Error('Unexpected escalation model order');
      const metrics: Record<string, number> = {};
      const attach = (keys: string[], cells: string[]) => {
        if (keys.length !== cells.length) throw new Error('Missing escalation values');
        keys.forEach((k, x) => metrics[k] = value(cells[x]));
      };
      attach(['sensitivity','specificity','missed','utility5','utility10'], r.slice(3,8));
      if (setting !== 'controller') attach(['ece','brier','auroc'], r.slice(8));
      if (setting === 'uncertainty') {
        attach(Object.keys(parts), variants[j].slice(1));
        attach(['abstain','answer','ask','escalate'], actions[j].slice(1));
      }
      if (setting === 'controller') attach(['delta1','delta2','delta5','delta10','delta20'], utility[j].slice(1));
      return { model, setting, score: value(r[2]), metrics,
        harness: setting === 'controller' ? 'Workflow-aware controller' : undefined };
    });
  },
};
export default board;
