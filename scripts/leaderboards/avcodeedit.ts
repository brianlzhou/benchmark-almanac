import { fetchText } from '../lib/util.ts';
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';

const home = 'https://avcodeedit.github.io/';
const names = {
  VOR: 'Valid Output Rate',
  TQ: 'Technical Quality',
  VA: 'Visual Aesthetics',
  MS: 'Motion Smoothness',
  AS: 'Appearance Stability',
  PQ: 'Production Quality',
  CU: 'Content Usefulness',
  SQ: 'Speech Quality',
  AVC: 'Audiovisual Correspondence',
  AVS: 'Audiovisual Synchronization',
  IF: 'Instruction Following',
  FP: 'Fidelity Preservation',
  VP: 'Visual Presentation',
  SI: 'Structural Integrity',
  DQ: 'Dynamic Quality',
  AQ: 'Audio Quality',
  AVT: 'Audio-Video Timing',
  Overall: 'Overall audiovisual quality',
};
const modalities = ['VQA', 'AQA', 'AVQA'];
const tasks = ['IF', 'FP'] as const;
const stats: Record<string, BoardStat> = {};
for (const [id, name] of Object.entries(names)) {
  if (id === 'Overall') continue;
  const unit = ['IF', 'FP', 'VOR'].includes(id) ? '%' : 'score';
  stats[id.toLowerCase()] = { name: name + ' (' + id + ')', unit, better: 'higher' };
}
for (const mode of modalities) {
  for (const t of tasks) {
    stats[(mode + t).toLowerCase()] = { name: mode + ' ' + names[t], unit: '%', better: 'higher' };
  }
}

interface Cell { value: number; display: string }
interface Result {
  id: string;
  name: string;
  group: string;
  metrics: Record<string, Cell>;
  qa: Record<string, Record<string, Cell>>;
}

function value(id: string, cell?: Cell): number {
  // The site prints VOR on a 0–1 scale and IF/FP as percentages. The five ratings are 1–5.
  const n = cell?.value;
  const rating = ['Overall', 'VP', 'SI', 'DQ', 'AQ', 'AVT'].includes(id);
  if (typeof n !== 'number' || !Number.isFinite(n) || !cell || !/^\d+(?:\.\d+)?$/.test(cell.display) ||
      Number(cell.display) !== n || (rating && (n < 1 || n > 5)) ||
      (id === 'VOR' && (n < 0 || n > 1)) || ((id === 'IF' || id === 'FP') && (n < 0 || n > 100))) {
    throw new Error('AVCodeEdit: invalid ' + id);
  }
  return id === 'VOR' ? Number((100 * n).toFixed(1)) : n;
}

export function parseAVCodeEdit(html: string, script: string): LeaderboardRow[] {
  const count = html.match(/Results for (\d+) model configurations on the 205-task test subset\./)?.[1];
  const json = script.trim().match(/^window\.AVCODEEDIT_DATA\s*=\s*(\{[\s\S]*\});?$/)?.[1];
  if (!json || !count || !html.includes('Overall audiovisual quality averages VP, SI, DQ, AQ, and AVT.')) {
    throw new Error('AVCodeEdit: test subset, quality definition or data format changed');
  }
  const data = JSON.parse(json);
  const rows: Result[] = data.models;
  if (!Array.isArray(rows) || rows.length < 13 || rows.length !== Number(count) ||
      data.project?.release_counts?.evaluated_model_configurations !== rows.length) {
    throw new Error('AVCodeEdit: incomplete model list');
  }
  const fields = data.metrics as {id: string; name: string}[];
  if (!Array.isArray(fields) || fields.length !== Object.keys(names).length ||
      !Object.entries(names).every(([id, name]) => fields.some(f => f.id === id && f.name === name))) {
    throw new Error('AVCodeEdit: metric definitions changed');
  }

  // Only models are ranked. The separate baseline describes the original videos.
  const ids = new Set<string>(), labels = new Set<string>();
  return rows.map(r => {
    if (!r.id?.trim() || !r.name?.trim() || ids.has(r.id) || labels.has(r.name.trim()) ||
        !['proprietary', 'open'].includes(r.group)) throw new Error('AVCodeEdit: invalid model entry');
    ids.add(r.id);
    labels.add(r.name.trim());
    const metrics: Record<string, number> = {};
    for (const id of Object.keys(names)) {
      if (id !== 'Overall') metrics[id.toLowerCase()] = value(id, r.metrics[id]);
    }
    for (const mode of modalities) {
      for (const t of tasks) metrics[(mode + t).toLowerCase()] = value(t, r.qa?.[mode]?.[t]);
    }
    // Keep the published Overall. The authors calculate it before rounding each component.
    return { model: r.name.trim(), score: value('Overall', r.metrics.Overall), metrics, open: r.group === 'open' };
  });
}

export default {
  benchmark: 'avcodeedit',
  url: home + '#leaderboard',
  feed: home + 'site-data.js',
  terms: 'Public results on the AVCodeEdit project page. The site lists no separate license for leaderboard data.',
  headline: 'Overall audiovisual quality on the 205-task test subset. The authors average five ratings from 1 to 5. IF measures instruction following and FP measures fidelity preservation.',
  stats,
  async fetch() {
    const html = await fetchText(home);
    const file = html.match(/<script\b[^>]*\bsrc=["'](site-data\.js(?:\?v=[a-zA-Z0-9_-]+)?)["']/)?.[1];
    if (!file) throw new Error('AVCodeEdit: missing results script');
    return parseAVCodeEdit(html, await fetchText(home + file));
  },
} satisfies Leaderboard;
