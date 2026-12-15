// Hardware Design MCP Benchmark evaluates stateful Model Context Protocol tool calling across 14 hardware design tools
// and six core task suites. Table 2 reports Expected Call Coverage (ECC), Extraneous Valid Call Rate (EVCR), and
// Tool Failure Rate (TFR) at each model's best ReAct configuration; Table 3 reports No-Call Accuracy (NCA) on Errors.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  round,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-industry.120.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^Gemma\s+4\s+31B$/i.test(s)) return 'Gemma 4 31B IT';
  if (/^Gemma\s+4\s+26B$/i.test(s)) return 'Gemma 4 26B A4B';
  if (/^Gemma\s+4\s+E4B$/i.test(s)) return 'Gemma 4 E4B IT';
  if (/^GPT-OSS\s+20B$/i.test(s)) return 'gpt-oss-20b';
  if (/^Qwen\s+3\.5\s+27B$/i.test(s)) return 'Qwen3.5-27B';
  if (/^Qwen\s+3\.6\s+27B$/i.test(s)) return 'Qwen3.6-27B';
  if (/^Llama\s+3\.1\s+8B$/i.test(s)) return 'Llama-3.1-8B-Instruct';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'hardware-design-mcp-benchmark',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-industry.120/',
  feed: FEED,
  terms: 'Tables 2 and 3 from the Hardware Design MCP Benchmark EMNLP 2026 Industry paper (ACL Anthology, CC BY 4.0).',
  stats: {
    evcr: {
      name: 'Extraneous Valid Call Rate (EVCR)',
      unit: '%',
      better: 'lower',
      note: 'Average extraneous valid tool-call rate across the six core suites.',
    },
    tfr: {
      name: 'Tool Failure Rate (TFR)',
      unit: '%',
      better: 'lower',
      note: 'Average failing tool-call rate across the six core suites.',
    },
    noCallAccuracy: {
      name: 'No-Call Accuracy (Errors)',
      unit: '%',
      better: 'higher',
      note: 'Accuracy on the 20 invalid-request tasks in the Errors suite requiring zero tool calls (Table 3).',
    },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Config\s+ECC\s*↑\s*EVCR\s*↓\s*TFR\s*↓/,
      /Table 2:\s*Best single ReAct configuration per model/,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(Gemma 4 \S+|GPT-OSS 20B|Qwen 3\.[56] 27B|Llama 3\.1 8B)\s+([A-Za-z]+\/[A-Za-z]+\/[A-Za-z]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(?:Gemma 4 \S+|GPT-OSS 20B|Qwen 3\.[56] 27B|Llama 3\.1 8B)\s+(\d+\.\d+)/,
      );
      if (!m) continue;
      const model = mapModel(m[1]);
      rows.push({
        model,
        setting: `ReAct (${m[2]})`,
        score: round(Number(m[3]) * 100, 2),
        metrics: {
          evcr: round(Number(m[4]) * 100, 2),
          tfr: round(Number(m[5]) * 100, 2),
          noCallAccuracy: round(Number(m[6]) * 100, 2),
        },
      });
    }
    if (rows.length < 7) throw new Error(`hardware-design-mcp-benchmark: expected 7 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
