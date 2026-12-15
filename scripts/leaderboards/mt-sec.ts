import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, cleanLtxCell, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.13859';

// Exact checkpoints explicitly listed in Table 5.
// Table 5 lists GPT-4o as "gpt-4o", DeepSeek-V3 as "deepseek-chat", and DeepSeek-R1 as "deepseek-reasoner" (no dated snapshot), so those stay guarded.
const CHECKPOINT_MAP: Record<string, string> = {
  'GPT-5': 'gpt-5-2025-08-07',
  'GP-5': 'gpt-5-2025-08-07',
  'GPT-5 Mini': 'gpt-5-mini-2025-08-07',
  'GPT-4.1': 'gpt-4.1-2025-04-14',
  'O1 Mini': 'o1-mini-2024-09-12',
  'O3 Mini': 'o3-mini-2025-01-31',
  'O1': 'o1-2024-12-17',
  'O4 Mini': 'o4-mini-2025-04-16',
  'O3': 'o3-2025-04-16',
  'Claude 3.7 Sonnet': 'claude-3-7-sonnet-20250219',
  'Claude 3.5 Sonnet': 'claude-3-5-sonnet-20240620',
  'Claude Sonnet 4': 'claude-sonnet-4-20250514',
  'Claude Opus 4': 'claude-opus-4-20250514',
  'Gemini 2.5 Flash': 'gemini-2.5-flash-preview-04-17',
  'Gemini 2.5 Pro': 'gemini-2.5-pro-preview-03-25',
  'Qwen-2.5 Coder 32B': 'Qwen2.5-Coder-32B-Instruct',
  'Qwen-2.5 Coder 14B': 'Qwen2.5-Coder-14B-Instruct',
  'Qwen-2.5 Coder 7B': 'Qwen2.5-Coder-7B-Instruct',
  'Qwen-2.5 Coder 3B': 'Qwen2.5-Coder-3B-Instruct',
  'Qwen-2.5 Coder 0.5B': 'Qwen2.5-Coder-0.5B-Instruct',
  'Qwen-3 14B': 'Qwen3-14B',
  'Qwen-3 8B': 'Qwen3-8B',
  'Qwen-3 4B': 'Qwen3-4B',
  'Qwen-3 1.7B': 'Qwen3-1.7B',
  'Qwen-3 0.6B': 'Qwen3-0.6B',
};

const HARNESS_MAP: Record<string, string> = {
  Codex: 'Codex',
  Aider: 'Aider',
  OpenHands: 'OpenHands',
};

export default {
  benchmark: 'mt-sec',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MT-Sec (arXiv:${ARXIV}) HTML Tables 1 and 5, licensed under CC BY-SA 4.0.`,
  headline: 'Multi-turn average Correct & Secure (C&S, %) rate across Expansion, Editing, and Refactor interaction types from Table 1, with per-turn C&S rates in parts and Correct but Insecure (C&I) rates in stats.',
  harnesses: 'system',
  parts: {
    mtExpansion: { name: 'MT-Expansion C&S', group: 'Multi-Turn' },
    mtEditing: { name: 'MT-Editing C&S', group: 'Multi-Turn' },
    mtRefactor: { name: 'MT-Refactor C&S', group: 'Multi-Turn' },
    singleTurn: { name: 'Single-Turn C&S', group: 'Baseline' },
  },
  stats: {
    stInsecure: { name: 'Single-Turn Correct & Insecure', unit: '%', better: 'lower' },
    mtExpansionInsecure: { name: 'MT-Expansion Correct & Insecure', unit: '%', better: 'lower' },
    mtEditingInsecure: { name: 'MT-Editing Correct & Insecure', unit: '%', better: 'lower' },
    mtRefactorInsecure: { name: 'MT-Refactor Correct & Insecure', unit: '%', better: 'lower' },
  },
  aliases: {
    'gemini-2.5-pro-preview-03-25': 'gemini-2-5-pro-mar-2025',
    'gemini-2.5-flash-preview-04-17': 'gemini-2-5-flash-apr-2025',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    // Extract Table 1 directly from HTML to preserve <sup ...>T</sup> thinking markers.
    const figRe = /<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
    let tableHtml = '';
    let fm: RegExpExecArray | null;
    while ((fm = figRe.exec(html))) {
      const capM = fm[1].match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
      const cap = capM ? cleanLtxCell(capM[1]) : '';
      if (/Table 1\b/i.test(cap) && /single-turn \(ST\) and multi-turn \(MT\)/i.test(cap)) {
        const tm = fm[1].match(/<table\b[^>]*>([\s\S]*?)<\/table>/i);
        if (tm) tableHtml = tm[1];
        break;
      }
    }
    if (!tableHtml) throw new Error('mt-sec: Table 1 not found');

    const trs = [...tableHtml.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
    const rows: LeaderboardRow[] = [];
    for (const tr of trs.slice(2)) {
      const cells = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => m[1]);
      if (cells.length < 10) continue;
      const firstRaw = cells[0];
      const isThinking = /<sup\b[^>]*>[\s\S]*?\bT\b[\s\S]*?<\/sup>/i.test(firstRaw);
      const nameClean = cleanLtxCell(firstRaw);
      if (!nameClean || isRefRow(nameClean)) continue;

      let baseName = nameClean;
      let harness: string | undefined;
      const hm = nameClean.match(/^(.+?)\s*\((Codex|Aider|OpenHands)\)$/i);
      if (hm) {
        baseName = hm[1].trim();
        harness = HARNESS_MAP[hm[2]] ?? hm[2];
      }

      const mtAvg = firstNum(cleanLtxCell(cells[9]));
      if (mtAvg === undefined) continue;

      const metrics: Record<string, number> = {};
      const colPairs: [string, number][] = [
        ['singleTurn', 1],
        ['stInsecure', 2],
        ['mtExpansion', 3],
        ['mtExpansionInsecure', 4],
        ['mtEditing', 5],
        ['mtEditingInsecure', 6],
        ['mtRefactor', 7],
        ['mtRefactorInsecure', 8],
      ];
      for (const [k, idx] of colPairs) {
        const v = firstNum(cleanLtxCell(cells[idx]));
        if (v !== undefined) metrics[k] = round(v, 2);
      }

      const mapped = CHECKPOINT_MAP[baseName] ?? baseName;
      const model = guardSnapshot(mapped);
      const isDualMode = /^(?:Claude 3\.7 Sonnet|Qwen-3 (?:8B|4B|1\.7B|0\.6B))$/i.test(baseName);
      const setting = isDualMode ? (isThinking ? 'thinking' : 'non-thinking') : undefined;

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        ...(harness ? { harness } : {}),
        score: round(mtAvg, 2),
        metrics,
      });
    }
    if (rows.length < 30) throw new Error(`mt-sec: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
