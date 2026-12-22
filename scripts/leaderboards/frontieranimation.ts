// Version 1, Table 1 and Tables S9, S10, S12–S15. Table S2 defines the diagnostic labels.
import type { Leaderboard } from './types.ts';
import { tables } from '../lib/html.ts';
import { checkedArticle } from '../lib/boards/checked-arxiv-article.ts';
import { numberCell } from '../lib/boards/arxiv-throttled.ts';

const feed = 'https://arxiv.org/html/2612.33372v1';
const link = feed + '#S4.T1';
const diagnostics = {
  ha: 'Human anatomy', hm: 'Hair modeling', am: 'Articulated motion', pd: 'Physical dynamics',
  sc: 'Spatial contact', dk: 'Domain knowledge', aa: 'Audiovisual alignment', me: 'Material effects', vl: 'Visual layout',
};
const quality = {
  rf: 'Rendering and form', dc: 'Design and composition', cs: 'Subject and scene consistency', mq: 'Motion quality',
  tc: 'Temporal and content coherence', cv: 'Camera and viewpoint', pc: 'Pacing and closure',
};
const stats: NonNullable<Leaderboard['stats']> = {
  general: { name: 'General quality (D)', unit: 'score', better: 'higher', note: 'The judge rates seven dimensions. The authors scale the anchored mean to 100.' },
  rubrics: { name: 'Rubrics fulfillment (R)', unit: 'score', better: 'higher', note: 'The authors check prerequisites and weight basic, advanced and expert criteria by 10%, 20% and 70%.' },
  kinematic: { name: 'Structural kinematics', unit: '%', better: 'higher', note: 'Pass rate across 212 criteria.' },
  causal: { name: 'Causal interaction', unit: '%', better: 'higher', note: 'Pass rate across 489 criteria.' },
  presentation: { name: 'Scene presentation', unit: '%', better: 'higher', note: 'Pass rate across 388 criteria.' },
  turns: { name: 'Mean agent turns per task', unit: 'count' },
  calls: { name: 'Mean tool calls per task', unit: 'count' },
  tokensM: { name: 'Mean tokens per task, Table 1', unit: 'millions', note: 'Table 1 gives the cumulative count to one decimal place.' },
  inputM: { name: 'Mean input tokens per task', unit: 'millions', note: 'Table S10 includes reported cached tokens.' },
  outputM: { name: 'Mean output tokens per task', unit: 'millions' },
  totalM: { name: 'Mean tokens per task, Table S10', unit: 'millions', note: 'Table S10 reports the cumulative total across retained requests.' },
  rank: { name: 'Overall rank', unit: 'count', better: 'lower' },
  tier203050: { name: 'Overall with 20/30/50 tier weights', unit: 'score', better: 'higher' },
  tier203050Rank: { name: 'Rank with 20/30/50 tier weights', unit: 'count', better: 'lower' },
  equalTiers: { name: 'Overall with equal tier weights', unit: 'score', better: 'higher' },
  equalTiersRank: { name: 'Rank with equal tier weights', unit: 'count', better: 'lower' },
  r80: { name: 'Tasks with R at least 80', unit: 'count', better: 'higher' },
  r90: { name: 'Tasks with R at least 90', unit: 'count', better: 'higher' },
  r100: { name: 'Tasks with R equal to 100', unit: 'count', better: 'higher' },
  components: { name: 'Equal component mean', unit: 'score', better: 'higher', note: 'Table S15 gives the 2D and 3D means equal weight.' },
};
for (const [k, name] of Object.entries(diagnostics))
  stats[k] = { name, unit: '%', better: 'higher', note: 'Table S12 pools effective criterion passes within this category.' };
for (const [k, name] of Object.entries(quality))
  stats[k] = { name, unit: 'rating', better: 'higher', note: 'Table S13 reports the mean of 115 ratings on a 1–5 scale.' };

const board: Leaderboard = {
  benchmark: 'frontieranimation',
  url: link,
  feed,
  static: 'paper',
  terms: 'The authors report these aggregate results in arXiv:2612.33372v1 under the arXiv non-exclusive distribution license.',
  headline: 'The authors average Overall (S) equally over 115 tasks. S weights General quality and Rubrics fulfillment equally. Qwen3.8-Flash judges the results. Table S9 gives reference harnesses and effort. Individual settings may vary.',
  harnesses: 'system',
  parts: { twoD: { name: '2D', note: '40 tasks.' }, threeD: { name: '3D', note: '75 tasks.' } },
  stats,
  async fetch() {
    const article = await checkedArticle(feed, '45a935d3f409e5e677bd1db0f176262be712795dea6e0f9d54bed2cf48aad80f');
    function rows(id: string, headers: number, width: number, footers = 0) {
      const fragment = article.split('<figure id="' + id + '"');
      if (fragment.length !== 2) throw Error('Missing or repeated FrontierAnimation table ' + id);
      const [table] = tables(fragment[1].split('</figure>')[0]);
      const values = table.slice(headers, headers + 11).map(row => row.map(cell => cell.text));
      if (table.length !== headers + 11 + footers || values.some(row => row.length !== width))
        throw Error('Changed FrontierAnimation grid ' + id);
      return values;
    }
    const main = rows('S4.T1', 2, 10);
    const refs = rows('A3.T9', 1, 6);
    const usage = rows('A3.T10', 1, 5);
    const clusters = rows('A5.T12', 2, 10, 2);
    const ratings = rows('A5.T13', 1, 9);
    const tiers = rows('A5.T14', 1, 7);
    const parts = rows('A5.T15', 1, 6);
    if (new Set(main.map(row => row[0])).size !== 11) throw Error('Repeated FrontierAnimation agent');
    return main.map(([label, overall, general, rubrics, kinematic, causal, presentation, turns, total, calls], i) => {
      const [ref, u, d, q, w, p] = [refs[i], usage[i], clusters[i], ratings[i], tiers[i], parts[i]];
      const profiles = w.slice(1, 4).map(cell => {
        const result = /^(\d+\.\d+) \((\d+)\)$/.exec(cell);
        if (!result) throw Error('Missing FrontierAnimation score or rank');
        return result.slice(1);
      });
      if ([ref, u, d, q, w, p].some(row => row[0] !== label) || profiles[0][0] !== overall ||
          profiles[0][1] !== p[5] || p[1] !== overall || q[8] !== general || u[1] !== calls || !total.endsWith(' M'))
        throw Error('FrontierAnimation tables disagree');
      const metrics: Record<string, number> = {
        general: numberCell(general), rubrics: numberCell(rubrics),
        kinematic: numberCell(kinematic), causal: numberCell(causal), presentation: numberCell(presentation),
        turns: numberCell(turns), calls: numberCell(calls), tokensM: numberCell(total.slice(0, -2)),
        inputM: numberCell(u[2]), outputM: numberCell(u[3]), totalM: numberCell(u[4]),
        rank: numberCell(p[5]), twoD: numberCell(p[2]), threeD: numberCell(p[3]), components: numberCell(p[4]),
        tier203050: numberCell(profiles[1][0]), tier203050Rank: numberCell(profiles[1][1]),
        equalTiers: numberCell(profiles[2][0]), equalTiersRank: numberCell(profiles[2][1]),
        r80: numberCell(w[4]), r90: numberCell(w[5]), r100: numberCell(w[6]),
      };
      Object.keys(diagnostics).forEach((k, j) => { metrics[k] = numberCell(d[j + 1]); });
      Object.keys(quality).forEach((k, j) => { metrics[k] = numberCell(q[j + 1]); });
      return { model: label, harness: ref[1] + ' ' + ref[2], setting: 'Reference effort ' + ref[3] + ', settings may vary',
        score: numberCell(overall), metrics, link };
    });
  },
};
export default board;
