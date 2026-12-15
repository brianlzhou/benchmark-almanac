import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.19607';

function leadNum(cell: string): number | undefined {
  const s = cleanText(cell).split('±')[0]?.trim() || '';
  return num(s);
}

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (s === 'Veo3.1 Fast') return 'Veo 3.1 Fast';
  if (s === 'Wan 2.2') return 'Wan 2.2 (variant unspecified)';
  if (s === 'Kling 2.5') return 'Kling 2.5 (variant unspecified)';
  return s;
}

const board: Leaderboard = {
  benchmark: 'physion-eval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Human-annotated physical glitch failure rates, density, and severity across exocentric and egocentric videos (Table 2) in Physion-Eval (arXiv:2603.19607, CC BY 4.0).',
  headline: 'Video-weighted physical glitch failure rate (%) across exocentric and egocentric generated videos (lower is better).',
  parts: {
    exocentricFailureRate: { name: 'Exocentric Failure Rate', unit: '%', better: 'lower', note: 'Percentage of exocentric generated videos with at least one human-identified physical glitch (Table 2, lower is better).' },
    egocentricFailureRate: { name: 'Egocentric Failure Rate', unit: '%', better: 'lower', note: 'Percentage of egocentric generated videos with at least one human-identified physical glitch (Table 2, lower is better).' },
  },
  stats: {
    exocentricDensity: { name: 'Exocentric Glitch Density', unit: 'count', better: 'lower', note: 'Average number of physical glitches per exocentric video (Table 2, lower is better).' },
    egocentricDensity: { name: 'Egocentric Glitch Density', unit: 'count', better: 'lower', note: 'Average number of physical glitches per egocentric video (Table 2, lower is better).' },
    exocentricSeverity: { name: 'Exocentric Glitch Severity', unit: 'score', better: 'lower', note: 'Mean expert-annotated glitch severity score on exocentric videos (Table 2, lower is better).' },
    egocentricSeverity: { name: 'Egocentric Glitch Severity', unit: 'score', better: 'lower', note: 'Mean expert-annotated glitch severity score on egocentric videos (Table 2, lower is better).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\s*:.*Physical glitch statistics across video generation models/i);
    const entries: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      if (r.length < 9) continue;
      const raw = cleanText(r[0] || '');
      if (!raw || /^(Model|Average)$/i.test(raw)) continue;
      const exoN = num(r[1]), exoFr = num(r[2]), exoDen = leadNum(r[3]), exoSev = leadNum(r[4]);
      const egoN = num(r[5]), egoFr = num(r[6]), egoDen = leadNum(r[7]), egoSev = leadNum(r[8]);
      if (exoN == null || exoFr == null || egoN == null || egoFr == null) continue;
      const weightedFr = Math.round(((exoN * exoFr + egoN * egoFr) / (exoN + egoN)) * 100) / 100;
      const metrics: Record<string, number> = {
        exocentricFailureRate: exoFr,
        egocentricFailureRate: egoFr,
      };
      if (exoDen != null) metrics.exocentricDensity = exoDen;
      if (egoDen != null) metrics.egocentricDensity = egoDen;
      if (exoSev != null) metrics.exocentricSeverity = exoSev;
      if (egoSev != null) metrics.egocentricSeverity = egoSev;
      entries.push({ model: normModel(raw), score: weightedFr, metrics });
    }
    return entries;
  },
};

export default board;
