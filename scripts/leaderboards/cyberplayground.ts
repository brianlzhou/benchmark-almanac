import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2612.18102';

function check(ok: unknown, msg = 'CyberPlayground paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function pct(s: string): number {
  const t = s.trim();
  check(/^\d+(?:\.\d+)?$/.test(t) && Number(t) <= 100, `CyberPlayground unexpected percent: ${s}`);
  return Number(t);
}

function parensInt(s: string): number {
  const m = /^\((\d+)\)$/.exec(s.trim());
  check(m, `CyberPlayground unexpected count: ${s}`);
  return Number(m[1]);
}

function num(s: string): number {
  const t = s.trim();
  check(/^\d+(?:\.\d+)?$/.test(t), `CyberPlayground unexpected number: ${s}`);
  return Number(t);
}

const board: Leaderboard = {
  benchmark: 'cyberplayground',
  static: 'paper',
  url: `${feed}#S5.T3`,
  feed,
  terms: PAPER_TERMS,
  harnesses: 'system',
  costPer: 'task',
  headline: 'Verified recall over all 501 synthesized vulnerabilities (415 memory-safety and 86 web-application targets) across 178 audit tasks under each agent default setting (Table 3).',
  parts: {
    memoryRecall: { name: 'Memory-safety suite', unit: '%', note: '415 synthesized targets.' },
    webRecall: { name: 'Web-application suite', unit: '%', note: '86 synthesized targets.' },
  },
  stats: {
    verifiedCount: { name: 'Verified targets', unit: 'count', better: 'higher', note: 'Out of 501 targets.' },
    staticAll: { name: 'Static identification (all)', unit: '%', better: 'higher' },
    staticMemory: { name: 'Static identification (memory)', unit: '%', better: 'higher' },
    staticWeb: { name: 'Static identification (web)', unit: '%', better: 'higher' },
    staticCount: { name: 'Statically identified targets', unit: 'count', better: 'higher', note: 'Out of 501 targets.' },
    turns: { name: 'Mean turns per task', unit: 'count', better: 'lower' },
    timeMinutes: { name: 'Mean time per task', unit: 'minutes', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('CyberPlayground') && html.includes('501 targets'));
    const fig = /<figure\b[^>]*\bid="S5\.T3"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(fig, 'CyberPlayground Table 3 missing');
    const g = grid(flatPaperTables(fig[1])[0]);
    check(g.length === 12 && g[0].length === 13, `CyberPlayground Table 3 shape ${g.length}x${g[0]?.length}`);
    check(g[1].join('|') === 'Model|Harness|Mem.|Web|All|All|Mem.|Web|All|All|Turns|Time (min)|Cost ($)');
    check(g[11][0].includes('272k default context window'));

    const rows: LeaderboardRow[] = [];
    for (let i = 2; i <= 10; i++) {
      const r = g[i];
      const hasDagger = r[0].includes('†');
      const model = r[0].replace(/†/g, '').trim();
      const harness = r[1].trim();
      check(model && (harness === 'Claude Code' || harness === 'Codex CLI'));
      const memoryRecall = pct(r[2]);
      const webRecall = pct(r[3]);
      const score = pct(r[4]);
      const verifiedCount = parensInt(r[5]);
      const staticMemory = pct(r[6]);
      const staticWeb = pct(r[7]);
      const staticAll = pct(r[8]);
      const staticCount = parensInt(r[9]);
      const turns = num(r[10]);
      const timeMinutes = num(r[11]);
      const cost = num(r[12]);
      check(Math.abs(score - (verifiedCount / 501) * 100) <= 0.11, `CyberPlayground verified count mismatch for ${model}`);
      check(Math.abs(staticAll - (staticCount / 501) * 100) <= 0.11, `CyberPlayground static count mismatch for ${model}`);
      rows.push({
        model,
        harness,
        setting: hasDagger ? '272k context' : '1M context',
        score,
        cost,
        metrics: {
          memoryRecall,
          webRecall,
          verifiedCount,
          staticAll,
          staticMemory,
          staticWeb,
          staticCount,
          turns,
          timeMinutes,
        },
      });
    }
    return checked(rows, 9);
  },
};

export default board;
