import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-industry.147.pdf';

const board: Leaderboard = {
  benchmark: 'forensicbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-industry.147/',
  feed: FEED,
  terms: 'Tables 1, 2, and 9 from the ForensicBench EMNLP 2026 Industry Track paper (ACL Anthology, CC BY 4.0).',
  headline: 'Macro-averaged Entry-F1 across 25 runs per model under the reference investigation scaffold.',
  aliases: {
    'Qwen3.5-397B': 'qwen3-5-397b-a17b',
    'Qwen3.5-122B': 'qwen3-5-122b-a10b',
    'Qwen3.6-35B': 'qwen-3-6-35b-a3b',
    'Mistral-Medium-3.5-128B': 'mistral-medium-3-5',
    'Mistral-Small-4-119B': 'mistral-small-4',
    'Gemma-4-31B': 'gemma-4-31b-it',
    'Gemma-4-E4B': 'gemma-4-e4b-it',
    'Granite-30B': 'granite-4-1-30b',
  },
  parts: {
    energy: 'Energy',
    healthcare: 'Healthcare',
    luxury: 'Luxury Goods',
    manufacturing: 'Manufacturing',
    transport: 'Transport',
  },
  stats: {
    typeF1: { name: 'Type-F1', unit: '%', better: 'higher' },
    recall: { name: 'Entry Recall', unit: '%', better: 'higher' },
    precision: { name: 'Entry Precision', unit: '%', better: 'higher' },
    coverage: { name: 'Coverage', unit: '%', better: 'higher' },
    consistency: { name: 'Consistency', unit: 'score', better: 'higher', note: 'Cross-replicate consistency on a 0 to 100 scale.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t1 = sliceBetween(text, /Provider\s+Params\s+E-F1\s+Type-F1/, /Table 1:\s*ForensicBench leaderboard/, 4000);
    const t2 = sliceBetween(text, /Model\s+En\s+Hl\s+Lx\s+Mn\s+Tr/, /Table 2:\s*Entry-F1/, 4000);
    const t9 = sliceBetween(text, /MiniMax-M2\.7\s+34\.7\s+\[/, /Table 9:\s*Entry-F1/, 4000);

    const sectors = new Map<string, Record<string, number>>();
    for (const line of t2.split(/\r?\n/)) {
      const left = line.slice(0, 82);
      const m = left.match(
        /^\s*(.+?)\s+(\d+(?:\.\d+)?)±\d+(?:\.\d+)?\s+(\d+(?:\.\d+)?)±\d+(?:\.\d+)?\s+(\d+(?:\.\d+)?)±\d+(?:\.\d+)?\s+(\d+(?:\.\d+)?)±\d+(?:\.\d+)?\s+(\d+(?:\.\d+)?)±\d+(?:\.\d+)?/,
      );
      if (!m) continue;
      const model = cleanCell(m[1]);
      if (!model || isRefRow(model)) continue;
      sectors.set(model, {
        energy: Number(m[2]),
        healthcare: Number(m[3]),
        luxury: Number(m[4]),
        manufacturing: Number(m[5]),
        transport: Number(m[6]),
      });
    }

    const cis = new Map<string, [number, number]>();
    for (const line of t9.split(/\r?\n/)) {
      const m = line.match(/^\s*(?:\d+\s+)?([A-Za-z][A-Za-z0-9.\-]+)\s+\d+(?:\.\d+)?\s+\[\s*(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)\]/);
      if (!m) continue;
      cis.set(cleanCell(m[1]), [Number(m[2]), Number(m[3])]);
    }

    const rows: LeaderboardRow[] = [];
    let pendingModel: string | null = null;
    for (const rawLine of t1.split(/\r?\n/)) {
      const trimmed = rawLine.trim();
      if (!trimmed || /^Provider\b/.test(trimmed)) continue;
      const numMatch = rawLine.match(
        /^\s*(.*?)\s+(?:MiniMax|Alibaba|Mistral AI|Google AI|OpenAI|IBM|Meta)\s+(\d+(?:\.\d+)?)B\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!numMatch) {
        const onlyModel = trimmed.match(/^([A-Za-z][A-Za-z0-9.\-]+?)(?:\s+[a-g])?$/);
        if (onlyModel) pendingModel = onlyModel[1];
        continue;
      }
      let model = cleanCell(numMatch[1]);
      if (!model && pendingModel) {
        model = pendingModel;
        pendingModel = null;
      }
      model = model.replace(/(?<=\dB|\.\d)[a-g]$/, '').replace(/\s+[a-g]$/, '').trim();
      if (!model || isRefRow(model)) continue;
      const ci = cis.get(model);
      const secParts = sectors.get(model) ?? {};
      rows.push({
        model: guardSnapshot(model),
        score: Number(numMatch[3]),
        params: Number(numMatch[2]),
        trials: 25,
        ...(ci ? { low: ci[0], high: ci[1] } : {}),
        metrics: {
          ...secParts,
          typeF1: Number(numMatch[4]),
          recall: Number(numMatch[5]),
          precision: Number(numMatch[6]),
          coverage: Number(numMatch[7]),
          consistency: Number(numMatch[8]),
        },
      });
    }
    return rows;
  },
};

export default board;
