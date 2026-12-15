// OmnilingualGAIA2 evaluates multilingual tool-using agents across 11 languages on GAIA2 execution, search, adaptability, and ambiguity tasks.
// Reads Table 1 from the OmnilingualGAIA2 arXiv HTML paper, reporting 10 target languages pass@3 average (%) as the headline score and English reference average in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2608.08775';

const languages: Record<string, string> = {
  tur: 'Turkish', jpn: 'Japanese', por: 'Portuguese', hin: 'Hindi', fra: 'French',
  cmn: 'Mandarin', deu: 'German', spa: 'Spanish', ita: 'Italian', ind: 'Indonesian',
};
const shares: NonNullable<Leaderboard['stats']> = {};
for (const [code, name] of Object.entries(languages)) {
  shares['agentShare_' + code] = {
    name: name + ' agent share of gap', unit: '%',
    note: 'Table 20 reports a reweighted share and 95% interval for Claude 4.7 Opus only.',
  };
}

const board: Leaderboard = {
  benchmark: 'omnilingual-gaia2',
  url: 'https://arxiv.org/abs/2608.08775',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Average pass@3 (%) across Execution, Search, Adaptability, and Ambiguity on the 10 target languages from Table 1, with English reference average in stats.',
  parts: {
    exec: 'Execution',
    search: 'Search',
    adapt: 'Adaptability',
    ambig: 'Ambiguity',
  },
  stats: {
    ...shares,
    agentShare: { name: 'Agent share of gap', unit: '%', note: 'Table 4 excludes infrastructure failures and reports a 95% interval across ten languages for Claude 4.7 Opus.' },
    translationShare: { name: 'Translation share of gap', unit: '%' },
    verifierShare: { name: 'Verifier share of gap', unit: '%' },
    englishRef: { name: 'English reference', unit: '%', better: 'higher' },
  },
  aliases: {
    'Claude-4.7-Opus': 'claude-opus-4-7',
    'GPT-5.4': 'gpt-5-4',
    'Gemini-3.1-Pro': 'gemini-3-1-pro',
    'Gemma-4-31B-Instruct': 'gemma-4-31b-it',
    'Qwen-3.6-27B': 'qwen3-6-27b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = paperTables(html).map(grid);
    const pooled = ts.find((g) => g[0]?.[1] === 'Share of gap' && g[0]?.[2] === '95% CI');
    const perLanguage = ts.find((g) => g[0]?.[0] === 'Lang' && g[0]?.[4] === 'Agent 95% CI');
    const table = ts.find(
      (t) => t[0]?.[0] === 'Agent' && t[0]?.includes('Exec.') && t[0]?.includes('Ambig.') && t[0]?.includes('Avg.'),
    );
    if (!table) throw new Error('OmnilingualGAIA2 Table 1 missing');
    let section: 'target' | 'english' | '' = '';
    const englishByModel = new Map<string, number>();
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      if (!r[0] && r[1]) {
        section = /Target-language/i.test(r[1]) ? 'target' : /English/i.test(r[1]) ? 'english' : '';
        continue;
      }
      const model = (r[0] ?? '').trim();
      const score = num(r[5]);
      if (!model || score === undefined) continue;
      if (section === 'english') {
        englishByModel.set(model, score);
        continue;
      }
      if (section !== 'target') continue;
      const metrics: Record<string, number> = {};
      const ex = num(r[1]); if (ex !== undefined) metrics.exec = ex;
      const sr = num(r[2]); if (sr !== undefined) metrics.search = sr;
      const ad = num(r[3]); if (ad !== undefined) metrics.adapt = ad;
      const am = num(r[4]); if (am !== undefined) metrics.ambig = am;
      // Tables 4 and 20 attribute the gap for Claude only. None of these intervals bounds pass@3.
      if (model === 'Claude-4.7-Opus') {
        if (!pooled || !perLanguage) throw new Error('OmnilingualGAIA2 gap tables missing');
        const put = (key: string, share: string, ci: string) => {
          const v = share.match(/^(\d+(?:\.\d+)?)%$/);
          const range = ci.match(/^\[(\d+(?:\.\d+)?), (\d+(?:\.\d+)?)\]$/);
          if (!v || !range || !(Number(range[1]) <= Number(v[1]) && Number(v[1]) <= Number(range[2]))) {
            throw new Error('Invalid gap share for ' + key);
          }
          metrics[key] = Number(v[1]);
          metrics[key + 'Low'] = Number(range[1]);
          metrics[key + 'High'] = Number(range[2]);
        };
        const names: Record<string, string> = {
          'Agent failure (model)': 'agentShare', 'Translation defect': 'translationShare', 'Verifier artefact': 'verifierShare',
        };
        for (const [label, share, ci] of pooled.slice(1)) {
          if (names[label]) put(names[label], share, ci);
        }
        for (const r of perLanguage.slice(1)) {
          if (languages[r[0]]) put('agentShare_' + r[0], r[3], r[4]);
        }
      }
      rows.push({ model, score, metrics });
    }
    for (const row of rows) {
      const en = englishByModel.get(row.model);
      if (en !== undefined) row.metrics = { ...row.metrics, englishRef: en };
    }
    return checked(rows, 7);
  },
};

export default board;
