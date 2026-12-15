import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanLtxCell, fetchArxivHtml, firstNum } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2601.13401';

// Table 3 embeds a nested <table> inside the "End-to-end, SQuID-Train" label cell;
// flatten nested tables before splitting outer <tr> rows so every evaluated system parses cleanly.
function parseTable3Rows(html: string): string[][] {
  const figRe = /<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
  let fm: RegExpExecArray | null;
  let targetTable = '';
  while ((fm = figRe.exec(html))) {
    if (/Table 3\b/i.test(fm[1]) && /QASR-A/.test(fm[1])) {
      const firstOpen = fm[1].indexOf('<table');
      const lastClose = fm[1].lastIndexOf('</table>');
      if (firstOpen >= 0 && lastClose > firstOpen) {
        targetTable = fm[1].slice(firstOpen, lastClose + 8);
      }
      break;
    }
  }
  if (!targetTable) throw new Error('SQuID Table 3 not found');

  // Replace inner nested <table>...</table> blocks with their plain text
  const innerStart = targetTable.indexOf('>') + 1;
  const innerEnd = targetTable.lastIndexOf('</table>');
  let body = targetTable.slice(innerStart, innerEnd);
  while (/<table\b/i.test(body)) {
    body = body.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (m) => cleanLtxCell(m));
  }

  const out: string[][] = [];
  for (const tr of body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => cleanLtxCell(c[1]));
    if (cells.some(Boolean)) out.push(cells);
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'squid-satellite',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'arXiv.org perpetual non-exclusive license (arXiv:2601.13401)',
  headline: 'Overall quantitative spatial reasoning accuracy (%) across 2,000 satellite imagery questions (Table 3)',
  parts: {
    tier1: { name: 'Tier 1 (Basic Quantification)', group: 'Difficulty Tier', unit: '%', better: 'higher' },
    tier2: { name: 'Tier 2 (Spatial Relationships)', group: 'Difficulty Tier', unit: '%', better: 'higher' },
    tier3: { name: 'Tier 3 (Complex Multi-Condition)', group: 'Difficulty Tier', unit: '%', better: 'higher' },
  },
  aliases: {
    'GPT-5': 'gpt-5',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen3-VL-30B-A3B-Thinking': 'qwen3-vl-30b-a3b-thinking',
    'GeoChat': 'geochat-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const rawRows = parseTable3Rows(html);

    const rows: LeaderboardRow[] = [];
    let section = '';
    for (const cells of rawRows) {
      let c = cells;
      if (/^(Modular,\s*predicted|End-to-end,\s*zero-shot|End-to-end,\s*SQuID-Train|Modular,\s*reference)/i.test(c[0] ?? '')) {
        section = c[0];
        c = c.slice(1);
      }
      if (/reference masks/i.test(section)) continue; // Oracle reference-mask replay (not ranked, 1,950 subset)
      if (c.length < 7) continue;

      const method = c[0]?.trim() ?? '';
      const baseLlm = c[1]?.trim() ?? '';
      const seg = c[2]?.trim() ?? '';
      const t1 = firstNum(c[3]);
      const t2 = firstNum(c[4]);
      const t3 = firstNum(c[5]);
      const overall = firstNum(c[6]);
      if (!method || overall === undefined) continue;

      let model: string;
      if (/^Modular/i.test(section)) {
        // Composite modular program-generation + segmentation pipeline stays isolated in others
        model = `${method} (${baseLlm} + ${seg})`;
      } else if (/SQuID-Train/i.test(section)) {
        // Fine-tuned LoRA checkpoint stays isolated in others
        model = 'Qwen2.5-VL-7B (LoRA, SQuID-Train)';
      } else if (/^Qwen2\.5-VL$/i.test(method) && /7B/i.test(baseLlm)) {
        model = 'Qwen2.5-VL-7B';
      } else if (/^Qwen3-VL$/i.test(method) && /30B-A3B/i.test(baseLlm)) {
        // Section 5.1 explicitly identifies Qwen3-VL-30B-A3B-Thinking
        model = 'Qwen3-VL-30B-A3B-Thinking';
      } else if (/^Qwen3-VL$/i.test(method) && /8B/i.test(baseLlm)) {
        // Paper does not specify Instruct vs Thinking for Qwen3-VL-8B
        model = 'Qwen3-VL-8B (variant unspecified)';
      } else {
        model = method;
      }

      const metrics: Record<string, number> = {};
      if (t1 !== undefined) metrics.tier1 = t1;
      if (t2 !== undefined) metrics.tier2 = t2;
      if (t3 !== undefined) metrics.tier3 = t3;

      rows.push({
        model,
        score: overall,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
