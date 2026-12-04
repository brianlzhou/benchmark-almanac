import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2605.21739';

const parseNum = (s: string | undefined): number | undefined => {
  if (!s) return undefined;
  const cleaned = s.replace(/[−–]/g, '-').replace(/([+-])\s*\1/g, '$1').replace(/([+-])\s+(?=\d)/g, '$1').trim();
  const m = cleaned.match(/[+-]?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : undefined;
};

const pct = (v: number | undefined): number | undefined =>
  v !== undefined && Number.isFinite(v) ? Math.round(v * 1000) / 10 : undefined;

const board: Leaderboard = {
  benchmark: 'attunebench',
  url: 'https://arxiv.org/abs/2605.21739',
  feed: FEED,
  static: 'paper',
  terms: 'Results table published in the AttuneBench paper on arXiv (2605.21739) by Thoughtful Lab and Pareto.',
  aliases: {
    'Opus 4.6': 'claude-opus-4-6',
    'Opus 4.7': 'claude-opus-4-7',
    'Sonnet 4.6': 'claude-sonnet-4-6',
    'Haiku 4.5': 'claude-haiku-4-5',
    'Gemini 3.1': 'gemini-3-1-pro',
    'Mistral Lg': 'mistral-large-3',
    'Qwen 2.5 72B': 'qwen2-5-72b',
  },
  stats: {
    pairwiseAcc: { name: 'Pairwise preference acc', unit: '%', better: 'higher', note: 'Accuracy predicting which response variant the human participant preferred.' },
    kendallTau: { name: 'Kendall tau', unit: 'score', better: 'higher', note: 'Rank-order agreement across response variants.' },
    emotionVa: { name: 'Emotion VA', unit: 'score', better: 'higher', note: 'Continuous valence-arousal emotion tracking score.' },
    emotionF1: { name: 'Emotion F1', unit: '%', better: 'higher', note: 'Turn-level F1 between predicted and participant-reported PANAS tags.' },
    binaryOmAcc: { name: 'Binary OM acc', unit: '%', better: 'higher', note: 'Agreement with participant labels on observed model behavior.' },
    binaryHpAcc: { name: 'Binary HP acc', unit: '%', better: 'higher', note: 'Agreement with participant labels on preferred model behavior.' },
    draftJudge: { name: 'Draft judge', unit: '%', better: 'higher', note: 'Mean of four LLM-judged response quality dimensions (reported separately from composite).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const res = await fetch(FEED);
    if (!res.ok) throw new Error(`attunebench ${res.status}`);
    const html = await res.text();
    const allTables = tables(html);
    const modeTables = allTables.filter(
      (t) => t.length >= 10 && t[0][0]?.text === 'Model' && t[0][1]?.text === 'Comp' && (t[0][2]?.text ?? '').includes('PW'),
    );
    if (!modeTables.length) throw new Error('attunebench: composite results tables not found');
    const modes = ['default', 'verbose', 'omniscient'];
    const rows: LeaderboardRow[] = [];
    modeTables.slice(0, 3).forEach((t, idx) => {
      const setting = modes[idx];
      for (const r of t.slice(1)) {
        const model = r[0]?.text?.trim();
        const score = parseNum(r[1]?.text);
        if (!model || score === undefined || /^(pooled|mean|average)/i.test(model)) continue;
        const metrics: Record<string, number> = {};
        const pw = pct(parseNum(r[2]?.text));
        const tau = parseNum(r[3]?.text);
        const eva = parseNum(r[4]?.text);
        const ef1 = pct(parseNum(r[5]?.text));
        const bom = pct(parseNum(r[6]?.text));
        const bhp = pct(parseNum(r[7]?.text));
        const jdg = pct(parseNum(r[8]?.text));
        if (pw !== undefined) metrics.pairwiseAcc = pw;
        if (tau !== undefined) metrics.kendallTau = tau;
        if (eva !== undefined) metrics.emotionVa = eva;
        if (ef1 !== undefined) metrics.emotionF1 = ef1;
        if (bom !== undefined) metrics.binaryOmAcc = bom;
        if (bhp !== undefined) metrics.binaryHpAcc = bhp;
        if (jdg !== undefined) metrics.draftJudge = jdg;
        rows.push({
          model,
          score,
          setting,
          date: '2026-05-27',
          metrics,
        });
      }
    });
    if (!rows.length) throw new Error('attunebench: no model rows parsed');
    return rows;
  },
};

export default board;
