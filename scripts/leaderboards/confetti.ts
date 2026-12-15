import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.394.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.acl-long.394/';

function normName(raw: string): string {
  const s = raw.replace(/[†‡]+/g, '').trim().toLowerCase();
  if (s === 'nova pro' || s === 'nova-pro') return 'Nova Pro';
  if (s === 'nova micro' || s === 'nova-micro') return 'Nova Micro';
  if (s === 'claude-3-5-sonnet') return 'Claude-3.5-Sonnet';
  if (s === 'claude-3-5-haiku') return 'Claude-3.5-Haiku';
  if (s === 'claude-3-sonnet') return 'Claude-3-Sonnet';
  if (s === 'claude-3-haiku') return 'Claude-3-Haiku';
  if (s === 'llama3-1-405b-instruct') return 'Llama-3.1-405B-Instruct';
  if (s === 'llama3-1-70b-instruct') return 'Llama-3.1-70B-Instruct';
  if (s === 'llama3-70b-instruct') return 'Llama-3-70B-Instruct';
  if (s === 'mistral-large-2407') return 'Mistral-Large-2407';
  if (s === 'command-r-plus') return 'Command R+';
  return raw.trim();
}

export default {
  benchmark: 'confetti',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from CONFETTI (ACL Anthology 2025.acl-long.394, Tables 4, 6, and 7), licensed under CC BY 4.0.',
  headline:
    'Conversational function-calling AST soft accuracy (%) from Table 4 of the CONFETTI paper (best of direct prompting and tool-use API mode per Footnote 3), paired with dialog acts accuracy (Table 6) and parameter validity rate (Table 7). Undated Claude 3.5 Sonnet and Command R+ snapshots are guarded.',
  stats: {
    dialog_act_acc: {
      name: 'Dialog Acts Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Coarse-grained response quality measured by dialog act match accuracy (Table 6).',
    },
    valid_parameters: {
      name: 'Parameter Validity Rate',
      unit: '%',
      better: 'higher',
      note: 'Percentage of non-hallucinated valid parameters in valid predicted action calls (Table 7).',
    },
  },
  aliases: {
    'Nova Pro': 'amazon-nova-pro',
    'Nova Micro': 'amazon-nova-micro',
    'Claude-3.5-Haiku': 'claude-3-5-haiku',
    'Claude-3-Sonnet': 'claude-3-sonnet',
    'Claude-3-Haiku': 'claude-3-haiku',
    'Llama-3.1-405B-Instruct': 'llama-3-1-405b',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Llama-3-70B-Instruct': 'llama-3-70b',
    'Mistral-Large-2407': 'mistral-large-2-jul-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);

    // Table 4: right column AST soft accuracy
    const sec4 = sliceBetween(text, /Nova Pro\s+Amazon\s+40\.91/i, /Table 4:\s*Model AST soft scores/i, 2500);
    const astRows: { key: string; score: number }[] = [];
    for (const line of sec4.split(/\r?\n/)) {
      const m = line.match(
        /(Nova Pro|Nova Micro|claude-3-5-sonnet|claude-3-5-haiku†?|claude-3-sonnet|claude-3-haiku|llama3-1-405b-instruct|llama3-1-70b-instruct|llama3-70b-instruct|mistral-large-2407†?|command-r-plus†?)\s+(?:Amazon|Anthropic|Meta|Mistral|Cohere)\s+(\d+\.\d{2})\s*$/i,
      );
      if (!m) continue;
      astRows.push({ key: normName(m[1]), score: Number(m[2]) });
    }
    if (astRows.length !== 11) {
      throw new Error(`confetti: expected 11 rows in Table 4, got ${astRows.length}`);
    }

    // Tables 6 (left) & 7 (right) sit side-by-side
    const sec67 = sliceBetween(text, /M\s*ODEL\s+DA ACCURACY/i, /Table 7:\s*Parameter validity rate/i, 3500);
    const daMap = new Map<string, number>();
    const vpMap = new Map<string, number>();
    for (const line of sec67.split(/\r?\n/)) {
      const left = line.slice(0, 82);
      const right = line.slice(82);
      const dm = left.match(
        /^\s*(nova-pro†?|nova-micro†?|claude-3-5-sonnet†?|claude-3-5-haiku†?|claude-3-sonnet|claude-3-haiku|llama3-1-70b-instruct|llama3-70b-instruct|mistral-large-2407†?|command-r-plus†?)\s+(\d+\.\d{2})\b/i,
      );
      if (dm) daMap.set(normName(dm[1]), Number(dm[2]));
      const vm = right.match(
        /(Nova Pro|Nova Micro|claude-3-5-sonnet|claude-3-5-haiku†?|claude-3-sonnet|claude-3-haiku|llama3-1-405b-instruct|llama3-1-70b-instruct|llama3-70b-instruct|mistral-large-2407†?|command-r-plus†?)\s+(\d+\.\d)%/i,
      );
      if (vm) vpMap.set(normName(vm[1]), Number(vm[2]));
    }

    return astRows.map(({ key, score }) => {
      const metrics: Record<string, number> = {};
      const da = daMap.get(key);
      const vp = vpMap.get(key);
      if (da !== undefined) metrics.dialog_act_acc = da;
      if (vp !== undefined) metrics.valid_parameters = vp;
      return {
        model: guardSnapshot(key),
        score,
        metrics,
      };
    });
  },
} satisfies Leaderboard;
