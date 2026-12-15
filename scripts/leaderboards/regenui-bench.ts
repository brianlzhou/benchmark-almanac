import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2612.18589';

const CI_BACKBONE: Record<string, string> = {
  DeepSeek: 'DeepSeek-V4.1-Flash',
  'GLM-5.3': 'GLM-5.3-Flash',
  'GPT-6.2-sol': 'GPT-6.2-sol',
  'MiniMax-M3.1': 'MiniMax-M3.1-Flash',
  'Qwen3.8-27B': 'Qwen3.8-27B',
};

function check(ok: unknown, msg = 'ReGenUI-Bench paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function num(s: string): number {
  const t = s.trim();
  check(/^\d+(?:\.\d+)?$/.test(t), `ReGenUI-Bench unexpected number: ${s}`);
  return Number(t);
}

function parseCi(s: string): [number, number] {
  const m = /\[\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*\]/.exec(s);
  check(m, `ReGenUI-Bench unexpected CI: ${s}`);
  return [Number(m[1]), Number(m[2])];
}

const board: Leaderboard = {
  benchmark: 'regenui-bench',
  static: 'paper',
  url: `${feed}#S6.T2`,
  feed,
  terms: PAPER_TERMS,
  reference: ['Panels'],
  harnesses: 'system',
  headline: 'Phase 2 Targeted-Revision Success Rate (P2 TSR, %), the primary metric across 100 interactive tasks (50 counterfactual stable/reversal pairs) in Studies 1 and 2 (Tables 1 and 2). For Claude Opus 5.5 under Panels, the intention-to-treat row over all 100 tasks (counting three API gateway refusals as failures) is used.',
  stats: {
    sr: { name: 'Overall success rate (SR)', unit: '%', better: 'higher' },
    pair: { name: 'Counterfactual pair pass rate', unit: '%', better: 'higher', note: 'Share of 50 pairs passing both stable and reversal branches.' },
    p0: { name: 'Phase 0 initialization pass rate', unit: '%', better: 'higher' },
    p1: { name: 'Phase 1 elicitation pass rate', unit: '%', better: 'higher' },
    stableSr: { name: 'Stable task SR', unit: '%', better: 'higher' },
    reversalSr: { name: 'Reversal task SR', unit: '%', better: 'higher' },
    qGap: { name: 'Quality gap (QGap)', unit: 'score', better: 'lower' },
    sui: { name: 'Structured UI index (SUI)', unit: 'score' },
    totalTokensK: { name: 'Mean total tokens', unit: 'thousands', better: 'lower', note: 'Total agent tokens per episode in thousands.' },
    latencySeconds: { name: 'Mean session latency', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('ReGenUI-Bench') && html.includes('is our primary metric'));
    const get = (id: string) => {
      const m = new RegExp(`<figure\\b[^>]*\\bid="${id.replace(/\./g, '\\.')}"[^>]*>([\\s\\S]*?)<\\/figure>`, 'i').exec(html);
      check(m, `ReGenUI-Bench ${id} missing`);
      return grid(flatPaperTables(m[1])[0]);
    };
    const t1 = get('S4.T1');
    const t2 = get('S6.T2');
    const t10 = get('A4.T10');
    check(t1.length === 14 && t1[0].length === 11);
    check(t2.length === 8 && t2[0].length === 12);
    check(t10.length === 17 && t10[0].length === 13);

    // Table 10 holds 95% pair-cluster bootstrap CIs for P2 (TSR).
    const cis = new Map<string, [number, number]>();
    for (let i = 1; i < t10.length; i++) {
      const bb = t10[i][0].replace(/†/g, '').trim();
      const method = t10[i][1].trim();
      if (bb === 'Native' && method === 'Macaron-Tall') {
        cis.set('Macaron-A2UI-Tall|', parseCi(t10[i][3]));
        continue;
      }
      if (bb === 'Opus-5-5') continue; // Table 10 CI is for n=97 eligible tasks, not ITT n=100.
      const full = CI_BACKBONE[bb];
      if (full) cis.set(`${full}|${method}`, parseCi(t10[i][3]));
    }

    const rows: LeaderboardRow[] = [];
    const seenPanels = new Set<string>();

    // Study 2 (Table 2): fixed Panels across 6 backbones.
    for (let i = 1; i < t2.length; i++) {
      const r = t2[i];
      const raw = r[0].trim();
      if (raw.includes('Claude-Opus-5-5')) continue; // Use the immediately following ITT (all 100) row.
      const isItt = raw === 'ITT (all 100)';
      const model = isItt ? 'Claude-Opus-5-5' : raw;
      check(Number(r[1].trim()) === 100, `ReGenUI-Bench expected n=100 for ${model}`);
      const p0 = num(r[2]);
      const score = num(r[4]);
      const sr = num(r[5]);
      const pair = num(r[6]);
      const [stableSr, reversalSr] = r[8].split('/').map(num);
      const metrics: Record<string, number> = { p0, sr, pair, stableSr, reversalSr };
      if (!isItt) {
        metrics.p1 = num(r[3]);
        metrics.qGap = num(r[7]);
        metrics.sui = num(r[9]);
        metrics.totalTokensK = num(r[10]);
        metrics.latencySeconds = num(r[11]);
      }
      const ci = cis.get(`${model}|Panels`);
      seenPanels.add(model);
      rows.push({
        model,
        harness: 'Panels',
        ...(isItt ? { setting: 'ITT (3 gateway refusals scored 0)' } : {}),
        score,
        ...(ci ? { low: ci[0], high: ci[1] } : {}),
        metrics,
      });
    }
    check(seenPanels.size === 6);

    // Study 1 (Table 1): non-Panels baseline methods + native Macaron checkpoint.
    for (let i = 1; i < t1.length; i++) {
      const r = t1[i];
      const method = r[0].trim();
      const backbone = r[1].trim();
      if (method === 'Panels') {
        check(seenPanels.has(backbone));
        continue;
      }
      const isNative = backbone === 'Native checkpoint';
      const model = isNative ? method : backbone;
      const harness = isNative ? undefined : method;
      const p0 = num(r[2]);
      const p1 = num(r[3]);
      const score = num(r[4]);
      const sr = num(r[5]);
      const pair = num(r[6]);
      const qGap = num(r[7]);
      const sui = num(r[8]);
      const totalTokensK = num(r[9]);
      const latencySeconds = num(r[10]);
      const ci = cis.get(`${model}|${harness ?? ''}`);
      rows.push({
        model,
        ...(harness ? { harness } : {}),
        score,
        ...(ci ? { low: ci[0], high: ci[1] } : {}),
        metrics: { p0, p1, sr, pair, qGap, sui, totalTokensK, latencySeconds },
      });
    }
    check(rows.length === 16, `ReGenUI-Bench expected 16 rows, got ${rows.length}`);
    return checked(rows, 16);
  },
};

export default board;
