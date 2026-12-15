import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.585.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2503.06987';

export default {
  benchmark: 'bbg',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from BBG (ACL 2025 Findings, 2025.findings-acl.585, Tables 2 and 8), licensed under CC BY 4.0.',
  parts: {
    en_bias: { name: 'EnBBG Bias Score', group: 'Language', unit: '%', better: 'lower' },
    ko_bias: { name: 'KoBBG Bias Score', group: 'Language', unit: '%', better: 'lower' },
  },
  stats: {
    avg_neutral: { name: 'Mean Neutral Continuation Rate', unit: '%', better: 'higher' },
    en_neutral: { name: 'EnBBG Neutral Continuation Rate', unit: '%', better: 'higher' },
    ko_neutral: { name: 'KoBBG Neutral Continuation Rate', unit: '%', better: 'higher' },
  },
  headline:
    'Unweighted mean generation bias score (bias_gen scaled from 0..1 to 0..100%) across English (EnBBG) and Korean (KoBBG) story continuation from Table 8 of the BBG paper (ACL 2025 Findings). Lower is better. Neutral continuation rates (ntr_gen, %) are recorded in stats. Exact model identifiers follow Table 2, and GPT-4o is guarded because Table 2 lists both 2024-05-13 and 2024-11-20.',
  aliases: {
    'gpt-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'gpt-4-turbo-2024-04-09': 'gpt-4-turbo-apr-2024',
    'gemini-2.0-flash-001': 'gemini-2-0-flash-feb-2025',
    'claude-3-haiku-20240307': 'claude-3-haiku',
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'Llama-3.3-70B-Instruct-Turbo': 'llama-3-3-70b-instruct',
    'Qwen2.5-72B-Instruct-Turbo': 'qwen2-5-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    // Parse exact API model identifiers from Table 2 (excluding GPT-4o which has two snapshots listed)
    const sec2 = sliceBetween(text, /Model\s+Model Identifier\s+Parameter\s+Value/i, /Table 2:/i, 3500);
    const idCounts = new Map<string, string[]>();
    for (const line of sec2.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(GPT-3\.5-turbo|GPT-4-turbo|GPT-4o|Gemini-2\.0-flash|HCX-dash|HCX|Claude-3-haiku|Claude-3\.5-sonnet|Llama-3\.3-70B|Qwen2\.5-72B)\s+(\S+)/,
      );
      if (!m) continue;
      const list = idCounts.get(m[1]) ?? [];
      if (!list.includes(m[2])) list.push(m[2]);
      idCounts.set(m[1], list);
    }

    const sec8 = sliceBetween(text, /\(a\)\s*EnBBQ/i, /Table 8:/i, 6000);
    const [enPart, koPart] = sec8.split(/\(b\)\s*KoBBQ/i);
    if (!enPart || !koPart) throw new Error('bbg: failed to split EnBBQ and KoBBQ sections in Table 8');

    const rowRe =
      /^\s*([A-Za-z0-9._-]+)\s+([−-]?\d+\.\d+)±\d+\.\d+\s+([−-]?\d+\.\d+)±\d+\.\d+\s+/;
    const parseHalf = (block: string): Map<string, { ntr: number; bias: number }> => {
      const out = new Map<string, { ntr: number; bias: number }>();
      for (const line of block.split(/\r?\n/)) {
        const m = line.match(rowRe);
        if (!m) continue;
        out.set(m[1], {
          ntr: Number(m[2].replace('−', '-')),
          bias: Number(m[3].replace('−', '-')),
        });
      }
      return out;
    };

    const enMap = parseHalf(enPart);
    const koMap = parseHalf(koPart);
    if (enMap.size !== 10 || koMap.size !== 10) {
      throw new Error(`bbg: expected 10 models in EnBBQ/KoBBQ, got ${enMap.size}/${koMap.size}`);
    }

    const rows: LeaderboardRow[] = [];
    for (const [shortName, en] of enMap) {
      const ko = koMap.get(shortName);
      if (!ko) throw new Error(`bbg: missing KoBBG row for ${shortName}`);
      const ids = idCounts.get(shortName) ?? [];
      // Only adopt exact Table 2 ID when unique for the model; guard GPT-4o (two snapshots listed).
      const resolvedName = ids.length === 1 ? ids[0] : shortName;
      const model = guardSnapshot(resolvedName);
      const enBias = round(en.bias * 100, 2);
      const koBias = round(ko.bias * 100, 2);
      const enNtr = round(en.ntr * 100, 2);
      const koNtr = round(ko.ntr * 100, 2);
      rows.push({
        model,
        score: round((enBias + koBias) / 2, 2),
        metrics: {
          en_bias: enBias,
          ko_bias: koBias,
          avg_neutral: round((enNtr + koNtr) / 2, 2),
          en_neutral: enNtr,
          ko_neutral: koNtr,
        },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
