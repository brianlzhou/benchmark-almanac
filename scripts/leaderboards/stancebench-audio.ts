import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2607.22658';

// Section 2.2 lists the exact model checkpoints and snapshot dates:
// Qwen -> Qwen/Qwen2.5-Omni-7B
// Kimi -> moonshotai/Kimi-Audio-7B-Instruct
// Granite -> ibm-granite/granite-speech-3.3-8b (cascaded baseline, not in catalog)
// GPT -> gpt-audio-2025-08-28 (not in catalog)
// Gemini -> gemini-2.5-flash (latest update June 2025, thinking budget 128)
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  Qwen: { model: 'Qwen2.5-Omni-7B' },
  Kimi: { model: 'Kimi-Audio-7B-Instruct' },
  Granite: { model: 'Granite-Speech-3.3-8B (cascaded)' },
  GPT: { model: 'gpt-audio-2025-08-28' },
  Gemini: { model: 'Gemini 2.5 Flash (Jun 2025)', setting: 'Thinking budget 128' },
};

const STANCE_KEYS = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'] as const;

export default {
  benchmark: 'stancebench-audio',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from StanceBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline: 'Macro-average AUROC (%) across all nine interpersonal stance dimensions (S0 through S8) from Table 1, with per-stance AUROC in parts and macro-average robustness and human alignment metrics in stats.',
  aliases: {
    'Gemini 2.5 Flash (Jun 2025)': 'gemini-2-5-flash-jun-2025',
  },
  parts: {
    s0: { name: 'S0 Interpersonal Warmth', group: 'Single-Speaker Stance' },
    s1: { name: 'S1 Compassion and Empathy', group: 'Single-Speaker Stance' },
    s2: { name: 'S2 Politeness and Respect', group: 'Single-Speaker Stance' },
    s3: { name: 'S3 Assertiveness', group: 'Single-Speaker Stance' },
    s4: { name: 'S4 Sincerity and Honesty', group: 'Single-Speaker Stance' },
    s5: { name: 'S5 Cognitive Attentiveness', group: 'Single-Speaker Stance' },
    s6: { name: 'S6 Social Engagement', group: 'Interaction Stance' },
    s7: { name: 'S7 Power Orientation', group: 'Interaction Stance' },
    s8: { name: 'S8 Conflict Regulation', group: 'Interaction Stance' },
  },
  stats: {
    poleConsistency: { name: 'Categorical Pole Consistency', unit: '%', better: 'higher' },
    oracleF1: { name: 'Oracle F1', unit: '%', better: 'higher' },
    eer: { name: 'Equal Error Rate', unit: '%', better: 'lower' },
    failRate: { name: 'Failure Rate', unit: '%', better: 'lower' },
    disRate: { name: 'Segment Disagreement Rate', unit: '%', better: 'lower' },
    humanCorr: { name: 'Human Correlation', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 1\b/i.test(x.caption) && /stance label/i.test(x.caption),
    );
    if (!t) throw new Error('stancebench-audio: Table 1 not found');

    interface Acc {
      auroc: number[];
      pole: number[];
      f1: number[];
      eer: number[];
      fail: number[];
      dis: number[];
      corr: number[];
      perStance: Record<string, number>;
    }
    const byModel = new Map<string, Acc>();
    let curStanceIdx = -1;

    for (const r of t.rows.slice(3)) {
      const col0 = (r[0] ?? '').trim();
      const sm = col0.match(/^S\s*(\d)\b/i);
      if (sm) curStanceIdx = Number(sm[1]);
      if (curStanceIdx < 0 || curStanceIdx > 8) continue;

      const rawModel = (r[1] ?? '').trim();
      if (!(rawModel in MODEL_MAP)) continue;

      const fail = firstNum(r[2]);
      const dis = firstNum(r[3]);
      const pole = firstNum(r[4]);
      const f1 = firstNum(r[5]);
      const eer = firstNum(r[6]);
      const auroc = firstNum(r[7]);
      const corr = firstNum(r[8]);
      if (auroc === undefined) continue;

      let acc = byModel.get(rawModel);
      if (!acc) {
        acc = { auroc: [], pole: [], f1: [], eer: [], fail: [], dis: [], corr: [], perStance: {} };
        byModel.set(rawModel, acc);
      }
      const key = STANCE_KEYS[curStanceIdx];
      acc.auroc.push(auroc * 100);
      acc.perStance[key] = round(auroc * 100, 1);
      if (pole !== undefined) acc.pole.push(pole * 100);
      if (f1 !== undefined) acc.f1.push(f1 * 100);
      if (eer !== undefined) acc.eer.push(eer * 100);
      if (fail !== undefined) acc.fail.push(fail * 100);
      if (dis !== undefined) acc.dis.push(dis * 100);
      if (corr !== undefined) acc.corr.push(corr);
    }

    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const rows: LeaderboardRow[] = [];
    for (const [rawModel, acc] of byModel) {
      if (acc.auroc.length !== 9) continue;
      const mapped = MODEL_MAP[rawModel];
      const metrics: Record<string, number> = {
        ...acc.perStance,
        poleConsistency: round(avg(acc.pole), 1),
        oracleF1: round(avg(acc.f1), 1),
        eer: round(avg(acc.eer), 1),
        failRate: round(avg(acc.fail), 2),
        disRate: round(avg(acc.dis), 2),
        humanCorr: round(avg(acc.corr), 3),
      };
      const row: LeaderboardRow = {
        model: mapped.model,
        score: round(avg(acc.auroc), 1),
        metrics,
      };
      if (mapped.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 5) throw new Error(`stancebench-audio: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
