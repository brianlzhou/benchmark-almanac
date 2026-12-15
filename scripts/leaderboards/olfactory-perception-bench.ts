import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2604.00002';

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (s === 'Gemini 2.5 Pro') return 'Gemini 2.5 Pro (snapshot unspecified)';
  if (s === 'DeepSeek Reasoner') return 'DeepSeek Reasoner (snapshot unspecified)';
  if (s === 'Llama 3.3 70B') return 'Llama-3.3-70B-Instruct';
  return guardSnapshot(s);
}

function normSetting(raw: string): string | undefined {
  const s = cleanText(raw).toLowerCase();
  if (!s || s === '-' || s === 'default') return undefined;
  return s;
}

const board: Leaderboard = {
  benchmark: 'olfactory-perception-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Compound-name prompt benchmark results across eight olfactory tasks (Table 3) in Olfactory Perception Benchmark (arXiv:2604.00002, CC BY 4.0).',
  headline: 'Unweighted mean accuracy (%) across eight olfactory reasoning tasks (1,010 questions total) using compound name prompts.',
  parts: {
    odorClassification: { name: 'Odor Classification', unit: '%', better: 'higher', note: 'Binary odorous/odorless classification accuracy (%, n=175).' },
    odorDescriptor: { name: 'Odor Descriptor', unit: '%', better: 'higher', note: 'Primary odor descriptor accuracy (%, n=175).' },
    odorIntensity: { name: 'Odor Intensity', unit: '%', better: 'higher', note: 'Odor intensity classification accuracy (%, n=175).' },
    odorPleasantness: { name: 'Odor Pleasantness', unit: '%', better: 'higher', note: 'Odor pleasantness classification accuracy (%, n=175).' },
    rata: { name: 'Rate-All-That-Apply', unit: '%', better: 'higher', note: 'Multi-label Rate-All-That-Apply score (%, n=100).' },
    odorSimilarity: { name: 'Odor Similarity', unit: '%', better: 'higher', note: 'Mixture odor similarity accuracy (%, n=100).' },
    receptorActivation: { name: 'Receptor Activation', unit: '%', better: 'higher', note: 'Human olfactory receptor activation score (%, n=80).' },
    smellId: { name: 'Smell Identification', unit: '%', better: 'higher', note: 'Smell Identification Test accuracy (%, n=30).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t3 = findTable(html, /Table\s+3\s*:.*Olfactory Perception.*benchmark results/i);
    const entries: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t3.rows) {
      const groupLabel = r[0]?.trim();
      if (groupLabel === 'Open-Source') { open = true; continue; }
      if (groupLabel === 'Closed-Source') { open = undefined; continue; }
      if (r.length < 11) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Model$/i.test(raw) || /^(Closed|Open)-Source$/i.test(raw)) continue;
      const overall = num(r[10]);
      if (overall == null) continue;
      const metrics: Record<string, number> = {};
      const oc = num(r[2]); if (oc != null) metrics.odorClassification = oc;
      const opd = num(r[3]); if (opd != null) metrics.odorDescriptor = opd;
      const oin = num(r[4]); if (oin != null) metrics.odorIntensity = oin;
      const opl = num(r[5]); if (opl != null) metrics.odorPleasantness = opl;
      const rata = num(r[6]); if (rata != null) metrics.rata = rata;
      const os = num(r[7]); if (os != null) metrics.odorSimilarity = os;
      const ora = num(r[8]); if (ora != null) metrics.receptorActivation = ora;
      const sit = num(r[9]); if (sit != null) metrics.smellId = sit;
      const setting = normSetting(r[1]);
      entries.push({
        model: normModel(raw),
        ...(open !== undefined ? { open } : {}),
        ...(setting ? { setting } : {}),
        score: overall,
        metrics,
      });
    }
    return entries;
  },
};

export default board;
