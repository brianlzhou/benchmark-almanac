// CHiME-4 noisy speech recognition challenge: 1-channel, 2-channel and 6-channel microphone tracks
// with unconstrained or baseline RNNLM language models. Headline score is Eval Real word error rate
// (%, lower is better), matching chime-6-track-2.ts. Dev Sim, Dev Real and Eval Sim WER are kept as parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const PAGE = 'https://www.chimechallenge.org/challenges/chime4/results';

const TRACKS: [string, string][] = [
  ['1-Channel, Unconstrained LM', '1-channel, unconstrained LM'],
  ['2-Channel, Unconstrained LM', '2-channel, unconstrained LM'],
  ['6-Channel, Unconstrained LM', '6-channel, unconstrained LM'],
  ['1-Channel, Baseline LM', '1-channel, baseline LM'],
  ['2-Channel, Baseline LM', '2-channel, baseline LM'],
  ['6-Channel, Baseline LM', '6-channel, baseline LM'],
];

const board: Leaderboard = {
  benchmark: 'chime-4',
  url: PAGE,
  feed: PAGE,
  static: 'paper',
  terms: 'Public CHiME-4 challenge results page; robots.txt returns 404 and the page states no separate score reuse terms.',
  parts: {
    evalSim: { name: 'Eval simulated WER', unit: '%', better: 'lower' },
    devReal: { name: 'Dev real WER', unit: '%', better: 'lower' },
    devSim: { name: 'Dev simulated WER', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const allTables = tables(html).filter((t) => t[0]?.some((c) => c.text === 'Eval Real') && t[0]?.some((c) => c.text === 'Team'));
    if (allTables.length < 6) throw new Error(`CHiME-4 expected 6 tables, found ${allTables.length}`);
    const rows: LeaderboardRow[] = [];
    for (let ti = 0; ti < TRACKS.length; ti++) {
      const setting = TRACKS[ti][1];
      const table = allTables[ti];
      const head = table[0].map((c) => c.text);
      const iTeam = head.indexOf('Team');
      const iPaper = head.indexOf('Paper');
      const iDevSim = head.indexOf('Dev Sim');
      const iDevReal = head.indexOf('Dev Real');
      const iEvalSim = head.indexOf('Eval Sim');
      const iEvalReal = head.indexOf('Eval Real');
      if (iTeam < 0 || iEvalReal < 0) throw new Error(`CHiME-4 table ${ti} headers changed`);
      for (const c of table.slice(1)) {
        const team = c[iTeam]?.text.replace(/^\*\s*/, '').trim();
        const evalReal = num(c[iEvalReal]?.text);
        if (!team || evalReal === undefined) continue;
        const metrics: Record<string, number> = {};
        const devSim = iDevSim >= 0 ? num(c[iDevSim]?.text) : undefined;
        const devReal = iDevReal >= 0 ? num(c[iDevReal]?.text) : undefined;
        const evalSim = iEvalSim >= 0 ? num(c[iEvalSim]?.text) : undefined;
        if (devSim !== undefined) metrics.devSim = devSim;
        if (devReal !== undefined) metrics.devReal = devReal;
        if (evalSim !== undefined) metrics.evalSim = evalSim;
        const href = iPaper >= 0 ? c[iPaper]?.html.match(/href="([^"]+)"/)?.[1] : undefined;
        const link = href ? new URL(href, PAGE).href : undefined;
        rows.push({
          model: team,
          submitter: team,
          score: evalReal,
          setting,
          ...(link ? { link } : {}),
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    }
    if (rows.length < 30) throw new Error(`CHiME-4 expected >= 30 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
