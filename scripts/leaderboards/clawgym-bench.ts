import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { check, checked, equal, num, pair, table } from '../lib/boards/companion-paper.ts';

const feed = 'https://arxiv.org/html/2604.26904v3';
const followUp = 'https://arxiv.org/html/2608.16798v1';
const parts = {
  productivity: 'Product. & Collab.', systems: 'Systems & Auto.', analysis: 'Analysis & Reason.',
  content: 'Content & Domain', planning: 'Planning & Knowl.', software: 'Software Dev.',
};
const columns = [...Object.values(parts), 'Avg.'];

export function parse(original: string, sequel: string) {
  const rows: LeaderboardRow[] = [];
  const seen = new Map<string, string[]>();
  function read(grid: string[][], section: string, expected: number) {
    const loop = section === 'Table 2';
    const [title,...data] = grid;
    if (loop) equal(title,['Model',...columns],'AgentLoop categories');
    else {
      equal(title,['Model','Pinch- Bench','ClawGym-Bench'],'ClawGym header');
      equal(data.shift(),columns,'ClawGym categories');
    }
    const later = section !== 'Table 6';
    let harness = later ? '' : 'OpenClaw';
    const start = rows.length;
    for (const r of data) {
      if (r.length === 1) {
        if (later) {
          check(['White-Box AgentLoop as Harness','OpenClaw as Harness','Claude Code as Harness'].includes(r[0]),'ClawGym harness');
          harness = r[0].replace(' as Harness','');
        }
        continue;
      }
      check(harness && r.length === (loop ? 8 : 9), 'ClawGym width or harness');
      // The leftmost score in Tables 6 and 1 is PinchBench. Table 2 omits that column.
      const values = r.slice(loop ? 1 : 2);
      const key = JSON.stringify([r[0],harness]);
      const previous = seen.get(key);
      if (previous) {
        // Table 1 repeats six original rows. Table 2 repeats three OpenClaw rows.
        equal(values,previous,'Repeated ClawGym score or category');
        continue;
      }
      seen.set(key,values);
      rows.push({model:r[0],harness,setting:'64K context · '+section,
        score:num(values[6]),metrics:pair(Object.keys(parts),values.slice(0,6)),
        ...(later ? {source:'clawgym2'} : {})});
    }
    equal(rows.length-start,expected,'ClawGym distinct runs in '+section);
  }
  read(table(original,'S6.T6.14.1','854f85f172372570ed83fb3b41a720ff61d24f1bcc8591e1397aa829bdb3c1c1',22),'Table 6',17);
  read(table(sequel,'S4.T1.11.1','968ff77a0ea6b66b1a2e07298ed1a098236f8f72c5f5938da972f43682d9a0bb',20),'Table 1',10);
  read(table(sequel,'S4.T2.7','4b8836921e371ba3f4bf0761040f4ab66f6e8dac67d9e0a00cc72b685c016856',11),'Table 2',5);
  return checked(rows,32);
}
const board: Leaderboard = {
  benchmark:'clawgym-bench', url:feed+'#S6.T6', feed, static:'paper', harnesses:'system', parts,
  terms:'The ClawGym authors publish their aggregate results in Table 6 of arXiv 2604.26904v3.',
  sources:{clawgym2:{name:'ClawGym II',url:followUp+'#S4.T1',feed:followUp,published:'2026-08-17',
    terms:'The ClawGym II authors publish additional ClawGym-Bench evaluations in Tables 1 and 2 of arXiv 2608.16798v1.'}},
  headline:'Pass@1 averages 200 task scores. On 44 tasks, code checks contribute 70% and GPT-5.4 contributes 30%. Each entry pairs a model with its harness.',
  async fetch() { return parse(await paperHtml(feed),await paperHtml(followUp)); },
};
export default board;
