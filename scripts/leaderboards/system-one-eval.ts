import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { text } from '../lib/html.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2612.22646';

function check(ok: unknown, msg = 'System One Eval paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

const board: Leaderboard = {
  benchmark: 'system-one-eval',
  static: 'paper',
  url: `${feed}#S3.SS1`,
  feed,
  terms: PAPER_TERMS,
  headline: 'Unweighted mean AUROC (0 to 1) across the 13 core regulated and sensitive text datasets (27,740 scored yes/no items, first pass) reported in Section 3.1, paired with model metadata from Table 1.',
  stats: {
    aurocDiffVsJev: { name: 'Pooled AUROC diff vs Jev', unit: 'score', better: 'higher', note: 'Random-effects meta-analysis difference over the 13 core datasets.' },
    labelFlipRate: { name: 'Repeat-run label flip rate', unit: '%', better: 'lower', note: 'Share of 29,738 items switching yes/no label across two identical calls.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('27,740') && html.includes('jev-1.13.0'));
    const f1 = /<figure\b[^>]*\bid="S3\.T1"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    const s31 = /<section\b[^>]*\bid="S3\.SS1"[^>]*>([\s\S]*?)<\/section>/i.exec(html);
    check(f1 && s31, 'System One Eval Table 1 or Section 3.1 missing');

    const t1 = grid(flatPaperTables(f1[1])[0]);
    check(t1.length === 9 && t1[0].length === 6, `System One Eval Table 1 shape ${t1.length}x${t1[0]?.length}`);
    check(t1[0].join('|') === 'SOM|Vendor|Parameters|Base model|Access|Released');

    const body = text(s31[1]).replace(/\s+/g, ' ');
    const main = /On average, Jev reached an AUROC of (\d+\.\d+), while the open 27B SOMs reached (\d+\.\d+) \(Decider\), (\d+\.\d+) \(InnerJev\) and (\d+\.\d+) \(Clef\), and the open 9B SOMs reached (\d+\.\d+) \(Nimble-9B\) and (\d+\.\d+) \(Clef-flash/.exec(body);
    const small = /with a mean AUROC of (\d+\.\d+) for laya-mlx and (\d+\.\d+) for GLiNER2\.5-Decide/.exec(body);
    const diffTop = /Decider and InnerJev did not differ from Jev, with pooled differences of ([+-]?\d+\.\d+) \(95% CI [^)]+\) and ([+-]?\d+\.\d+) \([^)]+\), respectively/.exec(body);
    const diffMid = /with pooled differences of ([+-]?\d+\.\d+) \(95% CI [^)]+\) for Clef, ([+-]?\d+\.\d+) \([^)]+\) for Clef-flash and ([+-]?\d+\.\d+) \([^)]+\) for Nimble-9B/.exec(body);
    const flips = /Jev changed its yes or no answer on \d+ items \((\d+\.\d+)%, 95% CI [^)]+\).*?while all open SOMs returned identical probabilities for every item/.exec(body);
    check(main && small && diffTop && diffMid && flips, 'System One Eval Section 3.1 prose scores changed');

    const scores: Record<string, { score: number; diff?: number }> = {
      'Jev (jev-1.13.0)': { score: Number(main[1]) },
      'Decider v1.1': { score: Number(main[2]), diff: Number(diffTop[1]) },
      'InnerJev-27B': { score: Number(main[3]), diff: Number(diffTop[2]) },
      Clef: { score: Number(main[4]), diff: Number(diffMid[1]) },
      'Clef-flash': { score: Number(main[6]), diff: Number(diffMid[2]) },
      'Nimble-9B': { score: Number(main[5]), diff: Number(diffMid[3]) },
      'laya-mlx': { score: Number(small[1]) },
      'GLiNER2.5-Decide': { score: Number(small[2]) },
    };
    const jevFlip = Number(flips[1]);

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i <= 8; i++) {
      const r = t1[i];
      const model = r[0].trim();
      const entry = scores[model];
      check(entry, `System One Eval unexpected Table 1 model: ${model}`);
      const pm = /^(\d+(?:\.\d+)?)B$/.exec(r[2].trim());
      const params = pm ? Number(pm[1]) : undefined;
      const access = r[4].trim();
      const open = access.startsWith('local');
      const license = access.includes('Apache 2.0') ? 'Apache-2.0' : undefined;
      const metrics: Record<string, number> = {
        labelFlipRate: open ? 0 : jevFlip,
      };
      if (entry.diff !== undefined) metrics.aurocDiffVsJev = entry.diff;
      rows.push({
        model,
        setting: 'First pass, 13 core datasets',
        open,
        ...(license ? { license } : {}),
        ...(params !== undefined ? { params } : {}),
        score: entry.score,
        metrics,
      });
    }
    return checked(rows, 8);
  },
};

export default board;
