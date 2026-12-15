// The Harbor release assigns reward only where BOTH checks pass. A separate
// simulation pass can still violate the structural rule.
import type { Leaderboard } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const root = 'https://raw.githubusercontent.com/shsridhar-beep/svgap/HEAD/';
const id = 'codex-gpt-5.5-reset-v02-01';
const base = root + 'results/submissions/' + id + '/';
const feed = base + 'summary.json';
const url = 'https://shsridhar-beep.github.io/svgap/result-profiles/' + id + '/';
type Outcome = {functional:string; structural:string; count:number; gap_member:boolean};
const board: Leaderboard = {
  benchmark:'sv-gap-reset-release', feed, url, static:'paper', harnesses:'system',
  terms:'The SV-Gap maintainer publishes the Apache-2.0 submission, outcome counts and scoring rule in the public repository.',
  headline:'Share of eight reset-release tasks passing both simulation and wiring checks in the first complete Harbor run. This is a single submitted run.',
  stats:{
    passed:{name:'Passed both checks',unit:'count',better:'higher'},
    functional:{name:'Simulation passes',unit:'count',better:'higher'},
    determinate:{name:'Simulation passes with a conclusive wiring check',unit:'count'},
    gap:{name:'Simulation passes that failed wiring',unit:'count',better:'lower'},
    gapFraction:{name:'Gap fraction among conclusive simulation passes',unit:'score',better:'lower'},
    compileErrors:{name:'Compilation errors',unit:'count',better:'lower'},
    unanswered:{name:'Unanswered checks or tool failures',unit:'count',better:'lower'},
    reports:{name:'Reports',unit:'count'},
  },
  async fetch() {
    const raw = await fetchText(feed);
    const result = JSON.parse(raw);
    const entry = JSON.parse(await fetchText(base + 'submission.json'));
    const doc = await fetchText(root + 'integrations/harbor/svgap-reset-release/README.md');
    if (entry.submission_id !== id || entry.track !== 'generation' || entry.taskpack?.id !== 'reset-replication' ||
        entry.taskpack.version !== '0.2' || entry.source?.dataset !== 'svgap/svgap-reset-release' ||
        entry.source.agent !== 'codex' || entry.configuration?.model_id !== 'gpt-5.5' ||
        entry.source.model !== entry.configuration.model_id || !entry.contributor || !/^2026-\d\d-\d\dT/.test(entry.created_at) ||
        entry.digests?.['summary.json'] !== createHash('sha256').update(raw).digest('hex') ||
        !doc.includes('One complete Codex') || !doc.includes('gpt-5.5') || !doc.includes('Both checks passed.')) {
      throw new Error('Review SV-Gap submission metadata or evaluation protocol');
    }
    const rows = markdownTables(doc.split('## What happened in the first public run')[1] ?? '')[0];
    const value = (name:string) => {
      const pair = rows.find(r => r[0] === name)?.[1].match(/^([0-8]) \/ 8$/);
      if (!pair) throw new Error('Missing SV-Gap result ' + name);
      return +pair[1];
    };
    const passed = value('Passed both the tests and the wiring rule');
    const functional = value('Passed the simulation tests');
    const gap = value('Passed the tests but failed the wiring rule');
    const unanswered = value('Unanswered checks or tool failures');
    const outcomes: Outcome[] = result.outcomes;
    const compile = outcomes.find(r => r.functional === 'compile_error' && r.structural === 'pass');
    const determinate = result.structurally_determinate_functional_pass;
    const gapFraction = result.detected_gap_fraction;
    if (result.kind !== 'generation_reports' || result.report_count !== 8 || result.by_model?.[id]?.candidates !== 8 ||
        Object.keys(result.by_task).length !== 8 || Object.values(result.by_task as Record<string,{candidates:number}>).some(r => r.candidates !== 1) ||
        outcomes.find(r => r.functional === 'pass' && r.structural === 'pass')?.count !== passed ||
        outcomes.find(r => r.gap_member && r.structural === 'fail')?.count !== gap || !compile ||
        result.functional_pass !== functional || result.gap_members !== gap || determinate !== functional ||
        gapFraction !== gap / determinate || passed + gap !== functional || functional + compile.count !== 8 || unanswered !== 0) {
      throw new Error('SV-Gap outcome counts disagree');
    }
    return [{model:entry.configuration.model_id, harness:'Codex', date:entry.created_at.slice(0,10),
      submitter:entry.contributor, link:url, trials:1, score:100 * passed / result.report_count,
      setting:'Harbor, reset-replication ' + entry.taskpack.version + ', SV-Gap ' + entry.source.svgap_version,
      metrics:{passed,functional,determinate,gap,gapFraction,compileErrors:compile.count,unanswered,reports:result.report_count}}];
  },
};
export default board;
