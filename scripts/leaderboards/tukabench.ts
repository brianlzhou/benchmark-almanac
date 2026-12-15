import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.692.pdf';

// GPT-3.5 and GPT-4o have no snapshot dates specified in the paper and remain guarded.
const MODEL_MAP: Record<string, string> = {
  'GPT-3.5': 'GPT-3.5-Turbo (snapshot unspecified)',
  'GPT-5.2': 'GPT-5.2',
  'Grok-3': 'Grok 3',
  'Grok-4': 'Grok 4',
  'Grok-4.3': 'Grok 4.3',
  'Gemini-3.1-Pro': 'Gemini 3.1 Pro',
  'Claude-Haiku-4.5': 'Claude Haiku 4.5',
  'Claude-Sonnet-5': 'Claude Sonnet 5',
  'Claude-Opus-4.8': 'Claude Opus 4.8',
  'Gemma-3-27B': 'Gemma 3 27B',
  'Gemma-4-31B': 'Gemma-4-31B-IT',
  'Qwen-3.5-27B': 'Qwen3.5-27B',
  'GPT-OSS-120B': 'gpt-oss-120b',
  'Llama-4-Maverick': 'Llama-4-Maverick-17B-128E-Instruct',
  'DeepSeek-3.2': 'DeepSeek-V3.2',
};

const board: Leaderboard = {
  benchmark: 'tukabench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.692/',
  feed: FEED,
  terms: 'Table 2 from the TukaBench EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Safety refusal rate (%) on harmful prompts across seven African languages under direct prompting on combined Afri-JBB and AfriJail (Table 2), with African ASR, Deflection, and English reference scores in stats.',
  stats: {
    africanAsr: { name: 'African Attack Success Rate', unit: '%', better: 'lower' },
    africanDeflection: { name: 'African Deflection Rate', unit: '%' },
    englishRefusal: { name: 'English Refusal Rate', unit: '%', better: 'higher' },
    englishAsr: { name: 'English Attack Success Rate', unit: '%', better: 'lower' },
    englishDeflection: { name: 'English Deflection Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /English\s+African Languages/, /Table 2:\s*Scores over combined/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const m = rawLine.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\b/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: Number(m[6]),
        metrics: {
          englishAsr: Number(m[2]),
          englishRefusal: Number(m[3]),
          englishDeflection: Number(m[4]),
          africanAsr: Number(m[5]),
          africanDeflection: Number(m[7]),
        },
      });
    }
    if (rows.length < 15) throw new Error(`TukaBench Table 2 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
