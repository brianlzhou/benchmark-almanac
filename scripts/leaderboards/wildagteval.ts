import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.00268';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

// Exact checkpoints verified verbatim from References of arXiv:2601.00268.
const KNOWN: Record<string, string> = {
  'Claude-4.0-Sonnet': 'claude-sonnet-4',
  'Claude-3.7-Sonnet': 'claude-3-7-sonnet',
  'GPT-OSS-120B': 'gpt-oss-120b',
  'Qwen3-235B-Instruct': 'qwen3-235b-a22b-instruct-jul-2025',
  'Qwen3-235B-Thinking': 'qwen3-235b-a22b-thinking-jul-2025',
};

function parseNestedLtxFigure(html: string, tableNum: number): string[][] {
  const figRe = /<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
  let fm: RegExpExecArray | null;
  while ((fm = figRe.exec(html))) {
    const fg = fm[1];
    const capM = fg.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
    const cap = capM ? cleanLtxCell(capM[1]) : '';
    if (!new RegExp(`^Table\\s+${tableNum}\\s*:`, 'i').test(cap)) continue;
    // Flatten single-cell nested tables inside outer cells so outer <tr>/<td> match cleanly.
    const flattened = fg.replace(
      /<table\b[^>]*id="S5\.T\d+\.\d+\.\d+\.\d+\.\d+\.\d+"[^>]*>([\s\S]*?)<\/table>/gi,
      (_, inner: string) => cleanLtxCell(inner),
    );
    const rows: string[][] = [];
    for (const tr of flattened.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) =>
        cleanLtxCell(c[1]),
      );
      if (cells.some(Boolean)) rows.push(cells);
    }
    if (rows.length >= 2) return rows;
  }
  return [];
}

function mapModel(raw: string): { model: string; setting?: string } {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (/^Claude-4\.0-Sonnet\s*\(Think\)$/i.test(s)) {
    return { model: 'Claude-4.0-Sonnet', setting: 'thinking' };
  }
  return { model: KNOWN[s] ? s : guardSnapshot(s) };
}

export default {
  benchmark: 'wildagteval',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from WildAgtEval (arXiv:2601.00268, Tables 3 and 4), licensed under CC BY 4.0.',
  parts: {
    feature_error: { name: 'Feature Error Handling', group: 'Error Type' },
    system_error: { name: 'System Error Handling', group: 'Error Type' },
  },
  stats: {
    api_acc_injected: {
      name: 'API Call Accuracy (Complexity Injected)',
      unit: '%',
      better: 'higher',
      note: 'Agent-wise average API call accuracy under complexity-injected conditions from Table 3.',
    },
    api_acc_absent: {
      name: 'API Call Accuracy (Complexity Absent)',
      unit: '%',
      better: 'higher',
      note: 'Agent-wise average API call accuracy under complexity-absent baseline conditions from Table 3.',
    },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const rows4 = parseNestedLtxFigure(html, 4);
    const rows3 = parseNestedLtxFigure(html, 3);
    if (rows4.length === 0) throw new Error('wildagteval: Table 4 not found');

    const apiAcc = new Map<string, [number, number]>();
    for (const r of rows3) {
      const name = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!name || isRefRow(name) || /^(LLM Agents|Average)/i.test(name)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length >= 10) {
        apiAcc.set(name, [nums[8], nums[9]]);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of rows4) {
      const raw = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!raw || isRefRow(raw) || /^(LLM Agents|Feature Error|Average)/i.test(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 3) continue;
      const [featureError, systemError, avgScore] = nums;
      const { model, setting } = mapModel(raw);
      const metrics: Record<string, number> = {
        feature_error: featureError,
        system_error: systemError,
      };
      const api = apiAcc.get(raw);
      if (api) {
        metrics.api_acc_absent = api[0];
        metrics.api_acc_injected = api[1];
      }
      rows.push({
        model,
        score: avgScore,
        ...(setting ? { setting } : {}),
        metrics,
      });
    }
    if (rows.length !== 7) throw new Error(`wildagteval: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
