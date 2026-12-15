import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.698.pdf';

// Section 4 specifies twelve instruction-tuned models
const MODEL_MAP: Record<string, string> = {
  'Claude-haiku-4.5': 'Claude Haiku 4.5',
  'Kimi-k2.5': 'Kimi K2.5',
  'Llama-3.1-70B': 'Llama-3.1-70B-Instruct',
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
  'Qwen2.5-14B': 'Qwen2.5-14B',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'interventionbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.698/',
  feed: FEED,
  terms: 'Table 3 from the InterventionBench Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean mid-task goal adaptability rate (%) averaged across AppWorld and WebArena on InterventionBench (Table 3), with per-environment adaptability in parts and post-intervention success and cancellation rates in stats.',
  parts: {
    appworldAdapt: { name: 'AppWorld Adaptability', unit: '%' },
    webarenaAdapt: { name: 'WebArena Adaptability', unit: '%' },
  },
  stats: {
    appworldSr: { name: 'AppWorld Post-Intervention SR', unit: '%', better: 'higher' },
    webarenaSr: { name: 'WebArena Post-Intervention SR', unit: '%', better: 'higher' },
    appworldCancel: { name: 'AppWorld Cancel SR', unit: '%', better: 'higher' },
    webarenaCancel: { name: 'WebArena Cancel SR', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /AppWorld\s+WebArena[\s\S]{0,200}?Model\s+SRA/, /Table 3:\s*We evaluate twelve/, 3500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]{2,25})\s{2,}(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s*±\s*\d+\.\d\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s*±\s*\d+\.\d\s+(\d+\.\d)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const appSr = Number(m[4]);
      const appAdapt = Number(m[5]);
      const appCancel = Number(m[6]);
      const webSr = Number(m[9]);
      const webAdapt = Number(m[10]);
      const webCancel = Number(m[11]);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round((appAdapt + webAdapt) / 2, 2),
        metrics: {
          appworldAdapt: appAdapt,
          webarenaAdapt: webAdapt,
          appworldSr: appSr,
          webarenaSr: webSr,
          appworldCancel: appCancel,
          webarenaCancel: webCancel,
        },
      });
    }
    if (rows.length < 12) throw new Error(`InterventionBench Table 3 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
