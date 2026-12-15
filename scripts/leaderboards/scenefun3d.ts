// The source reports no overall score. The headline is the plain mean of the 2 parts, computed by this importer.
// SceneFun3D's test leaderboard covers functionality segmentation and task-driven affordance grounding.
// AP at 50% overlap is the first metric common to both. Tables 2 and 3 supply the original LERF test-set baseline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const url = 'https://scenefun3d.github.io/benchmark';
const feed = 'https://teal-heliotrope-3b9297.netlify.app/.netlify/functions/leaderboard';
const pdf = 'https://openaccess.thecvf.com/content/CVPR2024/papers/Delitzas_SceneFun3D_Fine-Grained_Functionality_and_Affordance_Understanding_in_3D_Scenes_CVPR_2024_paper.pdf';
const groups = ['Functionality Segmentation','Task-Driven Affordance Grounding'];
const headers = [['AP','AP_50','AP_25'],['AP_50','AP_25']];
type Entry = {
  challenge_phase_split: number;
  submission__method_name: string;
  submission__participant_team__team_name: string;
  submission__submitted_at: string;
  submission__is_public: boolean;
  submission__is_verified_by_host: boolean;
  leaderboard__schema: { labels: string[] };
  result: number[];
};
type Board = { results: Entry[]; count: number; next: string | null; previous: string | null };

const board: Leaderboard = {
  benchmark: 'scenefun3d', url, feed,
  terms: 'The authors publish both test leaderboards on the SceneFun3D site. Tables 2 and 3 of the CVPR 2024 paper supply the LERF baseline.',
  headline: 'The headline averages AP at 50% overlap across both test tasks for the same team and method. The date marks completion of both submissions.',
  verified: 'Both entries verified by the SceneFun3D challenge host',
  parts: Object.fromEntries(groups.flatMap((group, i) => headers[i].map(name =>
    ['t' + i + name, { name: name.replace('_', ' at ') + (name.includes('_') ? '%' : ''), group, unit: '%' }]))),
  async fetch(): Promise<LeaderboardRow[]> {
    const rows = new Map<string, LeaderboardRow>();
    for (const i of [0, 1]) {
      const entries = await fetchJson<Board>(feed + (i ? '2' : ''));
      if (entries.next || entries.previous || entries.count !== entries.results.length) throw new Error('SceneFun3D incomplete page');
      for (const r of entries.results) {
        if (r.submission__is_public !== true) continue;
        if (r.challenge_phase_split !== [6119, 6121][i]) throw new Error('SceneFun3D test split changed');
        const submitter = r.submission__participant_team__team_name?.trim();
        const raw = r.submission__method_name?.trim();
        // The benchmark page links pico-mr to OpenTrack3D (arXiv:2512.03532). Both public
        // submissions are labelled only with their numeric identifiers.
        const model = submitter === 'pico-mr' && raw === (i === 0 ? '928' : '1007') ? 'OpenTrack3D' : raw;
        if (!model || !submitter || /^\d+$|^Entry \d+$|^unknown$/i.test(model)) continue;
        if (r.leaderboard__schema.labels.join('|') !== headers[i].join('|') || r.result.length !== headers[i].length ||
            !r.result.every(n => Number.isFinite(n) && n >= 0 && n <= 100)) throw new Error('SceneFun3D AP table changed');
        const date = r.submission__submitted_at.slice(0, 10);
        if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date))) throw new Error('SceneFun3D invalid submission date');
        const key = JSON.stringify([submitter, model]);
        const row: LeaderboardRow = rows.get(key) ?? { model, submitter, metrics: {}, score: NaN, verified: true };
        if (('t' + i + 'AP_50') in row.metrics!) throw new Error('SceneFun3D repeated team and method');
        for (const [j, field] of headers[i].entries()) row.metrics!['t' + i + field] = r.result[j];
        if (!row.date || date > row.date) row.date = date;
        if (r.submission__is_verified_by_host !== true) delete row.verified;
        if (model === 'OpenTrack3D' && submitter === 'pico-mr') row.link = 'https://arxiv.org/abs/2512.03532';
        rows.set(key, row);
      }
    }
    const complete = [...rows.values()].filter(r => 't0AP_50' in r.metrics! && 't1AP_50' in r.metrics!);
    if (!complete.some(x => x.model === 'OpenTrack3D' && x.submitter === 'pico-mr')) throw new Error('SceneFun3D missing joint result');
    for (const row of complete) row.score = (row.metrics!.t0AP_50 + row.metrics!.t1AP_50) / 2;
    // The archived paper is fixed. The two live feeds omit this reference row.
    complete.push({ model: 'LERF', submitter: 'SceneFun3D', score: (12.3 + 4.9) / 2, link: pdf,
      metrics: { t0AP: 4.8, t0AP_50: 12.3, t0AP_25: 18.1, t1AP_50: 4.9, t1AP_25: 11.3 } });
    return checked(complete, 2);
  },
};
export default board;
