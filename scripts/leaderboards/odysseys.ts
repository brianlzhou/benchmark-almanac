// The v1 leaderboard now includes runs beyond Tables 2 and 4 of the April paper.
// Read only the data literal. The same script also contains example videos.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { jsLiteral } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

type Tier = 'easy' | 'medium' | 'hard';
type Entry = {
  model: string;
  org: string;
  type: 'api' | 'open';
  agent: 'cua' | 'hybrid' | 'terminal' | 'macua';
  judge: number | null;
  avg: number;
  perfect: number;
  avg_steps: number;
  traj_eff: number;
  breakdown: Record<Tier, { perfect: number }> | null;
  note?: string;
};

function percent(n: number, field: string) {
  if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('Odysseys invalid ' + field);
  return n;
}

function identify(r: Entry): Pick<LeaderboardRow, 'model' | 'harness' | 'setting' | 'agentOrg'> {
  // The named systems use a model as their worker. Keep their scores off the standalone model ranking.
  if (r.agent === 'cua') {
    if (/[()]/.test(r.model)) throw new Error('Odysseys unexpected CUA label ' + r.model);
    return { model: r.model };
  }
  const parts = r.model.match(/^([^()]+?)\s+\(([^()]+)\)$/);
  const styles = { hybrid: 'Hybrid', terminal: 'Terminal', macua: 'Multi-agent CUA' };
  if (!parts || !Object.hasOwn(styles, r.agent)) throw new Error('Odysseys unknown system ' + r.model);
  const note = r.note ?? '';
  const version = note.match(/\bbcode (v[\d.]+\d)\b/i)?.[1];
  const effort = note.match(/\b(xhigh|high|medium|low) (?:reasoning )?effort\b/i)?.[1];
  const limit = note.match(/\b(\d+)-step budget\b/i)?.[1];
  const setting = [styles[r.agent], version, effort, limit && limit + '-step budget'].filter(Boolean).join(', ');
  return { model: parts[2].trim(), harness: parts[1].trim(), setting, agentOrg: r.org };
}

const board: Leaderboard = {
  benchmark: 'odysseys',
  url: 'https://odysseysbench.com/leaderboard',
  feed: 'https://odysseysbench.com/js/data.js',
  terms: 'Public results from the Odysseys v1 leaderboard, credited to the benchmark authors and submitting teams.',
  headline: 'Rubric Avg is the percentage of individual rubric checks passed across 200 live web tasks. Rows without a named system use the computer-use agent protocol.',
  harnesses: 'system',
  // The README labels the paper’s Qwen3.5 rows with an additional VL tag.
  aliases: { 'Qwen-3.5-VL-4B': 'qwen3-5-4b', 'Qwen-3.5-VL-9B': 'qwen3-5-9b' },
  chart: {
    title: 'Steps vs perfect score',
    x: { key: 'steps', label: 'Mean steps per task', unit: 'count', better: 'lower' },
    y: { key: 'rubricsPerfect', label: 'Perfect rubric rate', unit: '%', better: 'higher' },
    note: 'Agents count steps differently. One terminal step can execute many browser actions.',
  },
  parts: {
    easyPerfect: { name: 'Easy', group: 'Perfect rubric rate by difficulty', note: 'Share of the 45 easy tasks where every check passed.' },
    mediumPerfect: { name: 'Medium', group: 'Perfect rubric rate by difficulty', note: 'Share of the 46 medium tasks where every check passed.' },
    hardPerfect: { name: 'Hard', group: 'Perfect rubric rate by difficulty', note: 'Share of the 109 hard tasks where every check passed.' },
  },
  stats: {
    rubricsPerfect: { name: 'Perfect rubric rate', unit: '%', better: 'higher', note: 'Share of tasks where every rubric check passed.' },
    om2wJudge: { name: 'O-M2W judge score', unit: '%', better: 'higher' },
    steps: { name: 'Mean steps per task', unit: 'count', better: 'lower' },
    trajEff: { name: 'Trajectory efficiency', unit: '%', better: 'higher', note: 'The board reports rubric credit per step. WebWright and MACU use a ratio of means.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const source = await fetchText(this.feed);
    const matches = [...source.matchAll(/^\s*window\.LEADERBOARD\s*=\s*(?=\[)/gm)];
    if (matches.length !== 1) throw new Error('Missing or ambiguous Odysseys leaderboard');
    const data = jsLiteral<Entry[]>(source, matches[0].index + matches[0][0].length);
    if (!Array.isArray(data) || data.filter(r => r.agent === 'cua' && r.judge != null).length < 8) {
      throw new Error('Odysseys v1 paper results incomplete');
    }
    const seen = new Set<string>();
    return data.map(r => {
      if (!r.model?.trim() || !r.org?.trim() || !['api', 'open'].includes(r.type) ||
          !Number.isFinite(r.avg_steps) || r.avg_steps <= 0) throw new Error('Invalid Odysseys row');
      const entry = identify(r);
      const key = JSON.stringify([entry.model, entry.harness, entry.setting]);
      if (seen.has(key)) throw new Error('Duplicate Odysseys row ' + r.model);
      seen.add(key);
      const metrics: Record<string, number> = {
        rubricsPerfect: percent(r.perfect, 'perfect'),
        steps: r.avg_steps,
        trajEff: percent(r.traj_eff, 'traj_eff'),
      };
      if (r.judge !== null) metrics.om2wJudge = percent(r.judge, 'judge');
      if (r.breakdown !== null) {
        for (const tier of ['easy', 'medium', 'hard'] as const) {
          metrics[tier + 'Perfect'] = percent(r.breakdown?.[tier]?.perfect, tier);
        }
      }
      return { ...entry, score: percent(r.avg, 'avg'), open: r.type === 'open', metrics };
    });
  },
};

export default board;
