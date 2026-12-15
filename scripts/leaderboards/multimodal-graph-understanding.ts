import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.acl-long.404.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.acl-long.404/';

export default {
  benchmark: 'multimodal-graph-understanding',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Multimodal Graph Understanding Benchmark (ACL 2024, Table 4), licensed under CC BY 4.0.',
  parts: {
    english_overall: { name: 'English Overall', group: 'Language', unit: '%', better: 'higher' },
    chinese_overall: { name: 'Chinese Overall', group: 'Language', unit: '%', better: 'higher' },
    en_kg: { name: 'Knowledge Graph (EN)', group: 'English Graph Types', unit: '%', better: 'higher' },
    en_mind: { name: 'Mind Map (EN)', group: 'English Graph Types', unit: '%', better: 'higher' },
    en_route: { name: 'Route Map (EN)', group: 'English Graph Types', unit: '%', better: 'higher' },
    en_flowchart: { name: 'Flowchart (EN)', group: 'English Graph Types', unit: '%', better: 'higher' },
    en_gantt: { name: 'Gantt Chart (EN)', group: 'English Graph Types', unit: '%', better: 'higher' },
  },
  headline:
    'Mean response accuracy (%) averaged across Chinese and English graph images in Table 4 of the Multimodal Graph Understanding paper (ACL 2024), with separate English and Chinese overall scores plus per-graph-type English accuracies in parts. Higher is better. Underspecified LLaVA, Gemini, and GPT-4V checkpoints are guarded.',
  aliases: {
    'MiniGPT-4': 'minigpt-4',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Results of response accuracy for Chinese images\./i, /Table 4:/i, 2500);
    const zhMap = new Map<string, number[]>();
    const enMap = new Map<string, number[]>();
    let lang: 'zh' | 'en' = 'zh';

    for (const line of sec.split(/\r?\n/)) {
      if (/Chinese images/i.test(line)) {
        lang = 'zh';
        continue;
      }
      if (/English images/i.test(line)) {
        lang = 'en';
        continue;
      }
      const parsed = parsePdfRows(line, { minNums: 6, maxNums: 6 });
      if (parsed.length !== 1) continue;
      if (lang === 'zh') zhMap.set(parsed[0].label, parsed[0].nums);
      else enMap.set(parsed[0].label, parsed[0].nums);
    }

    const mapName = (raw: string): string => {
      if (/^LLaVA$/i.test(raw)) return 'LLaVA (version unspecified)';
      if (/^Gemini$/i.test(raw)) return 'Gemini (version unspecified)';
      if (/^GPT-4V$/i.test(raw)) return 'GPT-4V (snapshot unspecified)';
      return raw;
    };

    const rows: LeaderboardRow[] = [];
    for (const [raw, en] of enMap) {
      const zh = zhMap.get(raw);
      if (!zh) continue;
      rows.push({
        model: mapName(raw),
        score: round((zh[5] + en[5]) / 2, 2),
        metrics: {
          english_overall: en[5],
          chinese_overall: zh[5],
          en_kg: en[0],
          en_mind: en[1],
          en_route: en[2],
          en_flowchart: en[3],
          en_gantt: en[4],
        },
      });
    }
    if (rows.length !== 4) throw new Error(`multimodal-graph-understanding: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
