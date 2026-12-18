import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { javascriptData, requireBoard, unique, value } from '../lib/boards/published-rankings.ts';

const feed = 'https://raw.githubusercontent.com/zhihengli-casia/PureDocBench/main/README.md';
const components = 'https://zhihengli-casia.github.io/PureDocBench/data/leaderboard.js';
const groups: Record<string,string> = {
  'Pipeline / multi-stage specialists': 'Pipeline', 'End-to-end specialists': 'E2E',
  'General-purpose VLMs': 'General VLM', API: 'API', 'Open Weights': 'Open Weights',
};
const tracks = ['clean', 'digital', 'real'];
const stats: Record<string, BoardStat> = {
  activeParameters: { name: 'Active parameters', unit: 'billions' },
};
for (const track of tracks) {
  const name = track[0].toUpperCase() + track.slice(1);
  stats[track + 'TextEdit'] = { name: name + ' text edit distance', unit: 'score', better: 'lower' };
  stats[track + 'ReadingEdit'] = { name: name + ' reading order edit distance', unit: 'score', better: 'lower' };
  stats[track + 'Formula'] = { name: name + ' formula CDM', unit: 'score', better: 'higher' };
  stats[track + 'Table'] = { name: name + ' table TEDS', unit: 'score', better: 'higher' };
}
type Extra = {
  key: string; name: string; release_month: string; architecture: string; avg3: string; params?: string;
  source: string; evaluation_kind?: string; gt_revision?: string; api_version?: string;
  scores: Record<string, Record<string, string>>;
};

export function pureDocRows(readme: string, js: string) {
  const blocks = readme.split(/^## Main Leaderboard\s*$/m);
  requireBoard(blocks.length === 2, 'PureDocBench section');
  const section = blocks[1].split(/^## /m)[0];
  const n = section.match(/main leaderboard includes \*\*(\d+) models\*\*/);
  const candidates = tables(section).filter(t => t[0][0].text === 'Model (release)');
  requireBoard(n && candidates.length === 1 && section.includes('GT 2026-07-28') &&
    candidates[0][0].map(c => c.text).join('|') === 'Model (release)|Clean ↑|Digital ↑|Real ↑|Avg 3 ↑', 'PureDocBench score columns or revision');
  const source: Extra[] = javascriptData(js, 'const leaderboardData');
  requireBoard(Array.isArray(source) && new Set(source.map(e => e.key)).size === source.length, 'component identity');
  const extras = new Map<string, Extra>();
  for (const e of source) {
    // These archived entries have no corresponding name and release on the main board.
    if (e.key === 'navidc-ocr' || e.key === 'paddleocr-vl-1-6-layout-corrected') continue;
    requireBoard(e.name && ['paper', 'community'].includes(e.source) && !extras.has(e.name), 'repeated component model');
    extras.set(e.name,e);
  }
  requireBoard(extras.size >= 59, 'component coverage');
  const out: LeaderboardRow[] = [];
  const labels = new Set<string>();
  let group = '', remaining = 0, author = 0;
  for (const row of candidates[0].slice(1)) {
    if (row.length === 1) {
      const label = row[0].text.match(/^(.+) \((\d+)\)$/);
      requireBoard(label && groups[label[1]] && !remaining && row[0].attrs.colspan === '5' && !labels.has(label[1]), 'architecture group count');
      group = label[1]; remaining = Number(label[2]); labels.add(group);
      continue;
    }
    const parsed = row[0].text.match(/^(.+) \((\d{4}-(?:0[1-9]|1[0-2]))\)( · (?:Code · )?Author-reported)?$/);
    requireBoard(parsed && row.length === 5 && remaining-- > 0, 'model release or score cells');
    const [,model,month,reported] = parsed;
    const [clean,digital,real,score] = row.slice(1).map(c => value(c.text));
    requireBoard(Math.abs(score - (clean + digital + real) / 3) <= .0101, 'Avg3 reconciliation');
    const metrics: Record<string,number> = { clean, digital, real };
    const setting = [group, 'Released ' + month];
    const extra = extras.get(model);
    let params: number | undefined;
    if (reported) {
      author++;
      requireBoard(extra?.evaluation_kind === 'author-reported' && extra.gt_revision === '2026-07-28' && extra.api_version, 'author report');
      setting.push('Author-reported', extra.api_version, 'GT ' + extra.gt_revision);
    }
    if (extra) {
      requireBoard(extra.architecture === groups[group] && extra.release_month === month && Math.abs(value(extra.avg3) - score) <= .00501 &&
        Boolean(reported) === (extra.source === 'community'), 'component revision or average');
      for (const track of tracks) {
        const s = extra.scores[track];
        requireBoard(Math.abs(value(s.overall) - metrics[track]) <= .00501, 'component score mismatch');
        metrics[track+'TextEdit'] = value(s.text_edit, 0, 1);
        metrics[track+'ReadingEdit'] = value(s.reading_edit, 0, 1);
        metrics[track+'Formula'] = value(s.formula_cdm);
        metrics[track+'Table'] = value(s.table_teds);
        const reconstructed = (100 * (1 - metrics[track+'TextEdit']) + metrics[track+'Formula'] + metrics[track+'Table']) / 3;
        // Text edit can round to three places. The remaining terms and total round to two.
        requireBoard(Math.abs(value(s.overall) - reconstructed) <= .02501, 'track components');
      }
      if (extra.params && extra.params !== '—') {
        const size = extra.params.match(/^([\d.]+)(B|T)(?:\/([\d.]+)B)?$/);
        requireBoard(size, 'parameter scale');
        params = value(size[1],0,1e6) * (size[2] === 'T' ? 1000 : 1);
        requireBoard(params > 0, 'parameter count');
        if (size[3]) metrics.activeParameters = value(size[3],0,params);
      }
      extras.delete(model);
    }
    out.push({ model, score, setting: setting.join(' · '), preserveScorePrecision: true, metrics,
      ...(params ? { params } : {}), ...(reported ? { submitter: extra!.name.startsWith('BlueWolf-') ? 'Blue Wolf Labs' : undefined } : {}) });
  }
  requireBoard(!remaining && !extras.size && author >= 2 && out.length - author >= 82 && Number(n[1]) === out.length, 'PureDocBench coverage');
  return unique(out, 84);
}

export default {
  benchmark: 'puredocbench',
  url: 'https://github.com/zhihengli-casia/PureDocBench#main-leaderboard', feed,
  terms: 'The authors publish main scores in the README and track metrics in the public project leaderboard data file.',
  headline: 'Avg₃ is the mean of Clean, Digital and Real. Blue Wolf Labs reports scores on all pages, including those used for configuration selection.',
  parts: { clean: 'Clean', digital: 'Digital', real: 'Real' },
  stats, exactMetrics: Object.keys(stats),
  async fetch() { return pureDocRows(await fetchText(feed), await fetchText(components)); },
} satisfies Leaderboard;
