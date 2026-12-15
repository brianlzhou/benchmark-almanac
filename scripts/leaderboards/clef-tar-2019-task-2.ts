import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { siteTable, value, checked, fields } from '../lib/boards/project-site-tables.ts';

const feed = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11339526/';

const parts = { prognosis: 'Prognosis', qualitative: 'Qualitative', dta: 'DTA', intervention: 'Intervention' };
const statistics = { last: 'Last relevant rank', r5: 'Recall at 5%', r10: 'Recall at 10%',
  r20: 'Recall at 20%', r50: 'Recall at 50%', wss95: 'WSS at 95% recall', wss100: 'WSS at 100% recall' };
const stats: NonNullable<Leaderboard['stats']> = {
  wss95: { name: 'Work saved over sampling at 95% recall', unit: 'score', better: 'higher' },
};
for (const [part, group] of Object.entries(parts)) {
  for (const [key, label] of Object.entries(statistics)) {
    stats[part + '_' + key] = { name: group + ' · ' + label, unit: key === 'last' ? 'count' : 'score',
      better: key === 'last' ? 'lower' : 'higher' };
  }
}

// Only the two complete methods in Table 2, also included as controls in Table 3.
const methods = ['GPT_QA_Soft_Both_ReRank', 'GPT_QA_Hard_Both_ReRank'];
const board: Leaderboard = {
  benchmark: 'clef-tar-2019-task-2', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11339526/#ocae166-T3', feed, static: 'paper', harnesses: 'system', stats, parts,
  terms: 'PubMed Central hosts the authors’ public article and tables. The article terms apply.',
  headline: 'Akinseloyin and colleagues report mean average precision for both complete reranking systems across 31 test reviews.',
  async fetch() {
    const page = await fetchText(feed);
    if (!page.includes('gpt-3.5-turbo-16K') || !page.includes('TAR2019')) throw new Error('Check the CLEF model and edition');
    const detail = siteTable(page, 'Dataset|Papers|Models|L_Rel|MAP|R@5%|R@10%|R@20%|R@50%|WSS@95%|WSS@100%');
    const averages = siteTable(page, 'Models|MAP|WSS@95%',
      '|Prognosis|Qualitative|DTA|Intervention|Average|Prognosis|Qualitative|DTA|Intervention|Average');
    return checked(methods.map((harness) => {
      const matches = averages.filter((r) => r[0].text === harness);
      if (matches.length !== 1) throw new Error('Missing CLEF full method ' + harness);
      const row = matches[0];
      const metrics: Record<string, number> = { wss95: value(row[10].text) };
      let group = '';
      for (const r of detail) {
        if (r[0].text) group = r[0].text;
        if (r[2].text !== harness) continue;
        const i = Object.values(parts).indexOf(group);
        const key = Object.keys(parts)[i];
        if (i < 0 || metrics[key] !== undefined || value(r[4].text) !== value(row[i + 1].text)
            || value(r[9].text) !== value(row[i + 6].text)) throw new Error('Disagreement between CLEF tables');
        metrics[key] = value(r[4].text);
        const cells = [r[3], ...r.slice(5)];
        Object.assign(metrics, fields(Object.keys(statistics).map((k) => key + '_' + k), cells));
      }
      if (Object.keys(parts).some((k) => metrics[k] === undefined)) throw new Error('Missing CLEF category');
      return { model: 'gpt-3.5-turbo-16K', harness, score: value(row[5].text), metrics };
    }), 0, 1);
  },
};
export default board;
