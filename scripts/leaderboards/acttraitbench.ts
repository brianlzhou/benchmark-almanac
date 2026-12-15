// ActTraitBench measures personality consistency and the Knowledge-Decision Gap (GKD) across Big
// Five traits calibrated against 94 human participants. Table 2 reports per-trait explicit (K),
// implicit behavioral (D), signed gap (Delta = K - D), and global GKD across 14 LLMs; Table 3
// reports overall self-report and behavioral deviations under extreme trait injections.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.2068.pdf';

function mapIdentity(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  if (s === 'qwen3-235b-thinking') return { model: 'Qwen3-235B-A22B-Thinking (version unspecified)' };
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'acttraitbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2068/',
  feed: FEED,
  terms: 'Tables 2 and 3 from the ActTraitBench EMNLP 2026 Findings paper (ACL Anthology, CC BY 4.0).',
  stats: {
    deltaE: { name: 'Extraversion gap (K - D)', unit: 'score' },
    deltaA: { name: 'Agreeableness gap (K - D)', unit: 'score' },
    deltaC: { name: 'Conscientiousness gap (K - D)', unit: 'score' },
    deltaN: { name: 'Neuroticism gap (K - D)', unit: 'score' },
    deltaO: { name: 'Openness gap (K - D)', unit: 'score' },
    injectDeltaK: { name: 'Trait injection self-report deviation', unit: 'score', better: 'lower', note: 'Overall average absolute deviation of explicit self-reports under extreme trait injections.' },
    injectDeltaD: { name: 'Trait injection behavioral deviation', unit: 'score', better: 'lower', note: 'Overall average absolute deviation of implicit behaviors under extreme trait injections.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t2 = sliceBetween(text, /Ext \(E\)\s+Agr \(A\)\s+Con \(C\)/, /Table 2:\s*Main experimental results/, 4000);
    const t3 = sliceBetween(text, /High\s+Low\s+Overall/, /Table 3:\s*Average absolute deviations/, 3000);

    const t3Map = new Map<string, { injectDeltaK: number; injectDeltaD: number }>();
    for (const rawLine of t3.split(/\r?\n/)) {
      const right = rawLine.slice(65).trimEnd();
      const m = right.match(/^\s*([a-z][a-z0-9.\-]+)\s+((?:\d+\.\d+\s*){6})$/);
      if (!m) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length === 6) {
        t3Map.set(cleanCell(m[1]), {
          injectDeltaK: round(nums[4], 4),
          injectDeltaD: round(nums[5], 4),
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t2.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+((?:-?\d+\.\d+\s*){16})$/);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (/^Human Baseline$/i.test(rawName)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 16) continue;
      const deltaE = round(nums[2], 4);
      const deltaA = round(nums[5], 4);
      const deltaC = round(nums[8], 4);
      const deltaN = round(nums[11], 4);
      const deltaO = round(nums[14], 4);
      const gkd = round(nums[15], 4);
      const { model, setting } = mapIdentity(rawName);
      const extra = t3Map.get(rawName);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: gkd,
        trials: 3,
        metrics: {
          deltaE,
          deltaA,
          deltaC,
          deltaN,
          deltaO,
          ...(extra ?? {}),
        },
      });
    }

    if (rows.length < 14) throw new Error(`ActTraitBench: expected 14 LLM rows in Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
