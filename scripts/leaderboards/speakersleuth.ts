import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  Omnivinci: 'OmniVinci',
};

const board: Leaderboard = {
  benchmark: 'speakersleuth',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.944/',
  feed: 'https://aclanthology.org/2026.acl-long.944.pdf',
  terms: 'Tables 2 and 7 from the SpeakerSleuth paper at ACL 2026 (CC BY 4.0).',
  headline: 'Unweighted mean across all three speaker consistency tasks (Detection Balanced Accuracy, Localization Balanced F1, and Discrimination Classification Average Accuracy, %) for large audio-language models from Table 2.',
  parts: {
    detection: { name: 'Detection (Balanced Accuracy)', group: 'Task' },
    localization: { name: 'Localization (Balanced F1)', group: 'Task' },
    discrimination: { name: 'Discrimination (Classification Avg)', group: 'Task' },
  },
  stats: {
    discNdcg1: { name: 'Discrimination NDCG@1', unit: '%', better: 'higher' },
    discNdcg2: { name: 'Discrimination NDCG@2', unit: '%', better: 'higher' },
    discEm: { name: 'Discrimination Exact Match', unit: '%', better: 'higher' },
    detS1: { name: 'Detection Scenario 1', unit: '%', better: 'higher' },
    detS2: { name: 'Detection Scenario 2', unit: '%', better: 'higher' },
    detS3: { name: 'Detection Scenario 3', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Detection\s+Localization\s+Discrimination[\s\S]*?Large Audio-Language Models/, /Speaker Embedding Methods/, 5000);
    const out: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.-]+)\s+((?:\d+\.\d+\s+){19}\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const model = MODEL_MAP[raw] ?? guardSnapshot(raw);
      const n = m[2].trim().split(/\s+/).map(Number);
      const detection = n[3];
      const localization = n[11];
      const discrimination = n[16];
      out.push({
        model,
        score: round((detection + localization + discrimination) / 3, 2),
        metrics: {
          detection,
          localization,
          discrimination,
          discNdcg1: n[17],
          discNdcg2: n[18],
          discEm: n[19],
          detS1: n[0],
          detS2: n[1],
          detS3: n[2],
        },
      });
    }
    if (out.length !== 12) throw new Error(`speakersleuth: expected 12 LALM rows, got ${out.length}`);
    return out;
  },
};

export default board;
