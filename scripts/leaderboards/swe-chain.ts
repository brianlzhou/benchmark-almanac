import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, cleanLtxCell, firstNum } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.14415';

const MODEL_MAP: Record<string, string> = {
  'claude-opus-4.7': 'Claude Opus 4.7',
  'claude-opus-4.6': 'Claude Opus 4.6',
  'claude-sonnet-4.6': 'Claude Sonnet 4.6',
  'minimax-m2.7-hs': 'MiniMax M2.7',
};

function agentFromCellHtml(cellHtml: string): string | undefined {
  if (/claudecode/i.test(cellHtml)) return 'Claude Code';
  if (/codex/i.test(cellHtml)) return 'Codex';
  if (/opencode/i.test(cellHtml)) return 'OpenCode';
  return undefined;
}

interface RawRow {
  agent?: string;
  cells: string[];
}

function parseIconTable(html: string, captionRe: RegExp): RawRow[] {
  const figRe = /<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
  let fm: RegExpExecArray | null;
  while ((fm = figRe.exec(html))) {
    const fg = fm[1];
    const capM = fg.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
    const caption = capM ? cleanLtxCell(capM[1]) : '';
    if (!captionRe.test(caption.trim())) continue;
    const out: RawRow[] = [];
    const trs = [...fg.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
    for (const tr of trs) {
      const tds = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)];
      if (tds.length < 4) continue;
      const agent = agentFromCellHtml(tds[0][1] ?? '');
      const cells = tds.map((c) => cleanLtxCell(c[1] ?? ''));
      out.push({ agent, cells });
    }
    return out;
  }
  return [];
}

const board: Leaderboard = {
  benchmark: 'swe-chain',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 3 average F1-score (%) across 12 multi-release Python package upgrade chains (155 sequential upgrades), paired with Build and Build+Fix resolving/precision rates, final passing rate, and Table 5 per-chain runtime, API cost, tokens, and tool-use stats.',
  harnesses: 'system',
  costPer: 'task',
  stats: {
    resolvingBuild: { name: 'Resolving (Build)', unit: '%', better: 'higher' },
    resolvingBuildFix: { name: 'Resolving (Build+Fix)', unit: '%', better: 'higher' },
    precisionBuild: { name: 'Precision (Build)', unit: '%', better: 'higher' },
    precisionBuildFix: { name: 'Precision (Build+Fix)', unit: '%', better: 'higher' },
    finalPassing: { name: 'Final Passing Rate', unit: '%', better: 'higher' },
    runtimeHours: { name: 'Runtime per Chain (Build+Fix)', unit: 'hours', better: 'lower' },
    cost: { name: 'API Cost per Chain', unit: 'usd', better: 'lower' },
    tokensM: { name: 'Tokens per Chain (M)', unit: 'millions', better: 'lower' },
    toolCalls: { name: 'Tool Calls per Chain', unit: 'count', better: 'lower' },
    toolSuccess: { name: 'Tool Call Success Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const t3 = parseIconTable(html, /^Table\s*3:/i);
    if (!t3.length) throw new Error('swe-chain: Table 3 not found');
    const t5 = parseIconTable(html, /^Table\s*5:/i);

    const effByKey = new Map<string, {
      runtimeHours?: number;
      cost?: number;
      tokensM?: number;
      toolCalls?: number;
      toolSuccess?: number;
    }>();
    for (const r of t5) {
      if (!r.agent) continue;
      const rawM = (r.cells[2] ?? '').trim();
      if (!rawM) continue;
      effByKey.set(`${r.agent}||${rawM}`.toLowerCase(), {
        runtimeHours: firstNum(r.cells[4]),
        cost: firstNum(r.cells[5]),
        tokensM: firstNum(r.cells[6]),
        toolCalls: firstNum(r.cells[7]),
        toolSuccess: firstNum(r.cells[8]),
      });
    }

    const out: LeaderboardRow[] = [];
    for (const r of t3) {
      if (!r.agent) continue;
      const rawM = (r.cells[2] ?? '').trim();
      if (!rawM || /^Average$/i.test(rawM)) continue;
      const score = firstNum(r.cells[7]);
      if (score === undefined) continue;

      const model = MODEL_MAP[rawM.toLowerCase()] ?? rawM;
      const setting = /-HS$/i.test(rawM) ? 'highspeed' : undefined;
      const metrics: Record<string, number> = {};
      const rb = firstNum(r.cells[3]);
      const rbf = firstNum(r.cells[4]);
      const pb = firstNum(r.cells[5]);
      const pbf = firstNum(r.cells[6]);
      const fp = firstNum(r.cells[8]);
      if (rb !== undefined) metrics.resolvingBuild = rb;
      if (rbf !== undefined) metrics.resolvingBuildFix = rbf;
      if (pb !== undefined) metrics.precisionBuild = pb;
      if (pbf !== undefined) metrics.precisionBuildFix = pbf;
      if (fp !== undefined) metrics.finalPassing = fp;

      const eff = effByKey.get(`${r.agent}||${rawM}`.toLowerCase());
      if (eff?.runtimeHours !== undefined) metrics.runtimeHours = eff.runtimeHours;
      if (eff?.cost !== undefined) metrics.cost = eff.cost;
      if (eff?.tokensM !== undefined) metrics.tokensM = eff.tokensM;
      if (eff?.toolCalls !== undefined) metrics.toolCalls = eff.toolCalls;
      if (eff?.toolSuccess !== undefined) metrics.toolSuccess = eff.toolSuccess;

      out.push({
        model,
        harness: r.agent,
        ...(setting ? { setting } : {}),
        score,
        ...(eff?.cost !== undefined ? { cost: eff.cost } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
