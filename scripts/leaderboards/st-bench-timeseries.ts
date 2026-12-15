import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.702.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-5.2': 'GPT-5.2',
  'Claude-4.5-Sonnet': 'Claude Sonnet 4.5',
  'Qwen3-8B': 'Qwen3-8B',
  'Qwen3-VL-8B-Instruct': 'Qwen3-VL-8B-Instruct',
  'Time-MQA-7B': 'Time-MQA-7B',
  'ChatTS-8B': 'ChatTS-8B',
  'Time-R1-7B': 'Time-R1-7B',
  'STReasoner-8B (Ours)': 'STReasoner-8B',
};

const board: Leaderboard = {
  benchmark: 'st-bench-timeseries',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.702/',
  feed: FEED,
  terms: 'Table 1 from the STReasoner ACL 2026 paper (2026.acl-long.702, ACL Anthology, CC BY 4.0).',
  headline: 'Mean accuracy (%) across T1 Etiological, T2 Entity, and T3 Correlation reasoning tasks on ST-Bench from Table 1, with per-task accuracy in parts and T4 Forecasting MAE and total input tokens in stats.',
  costPer: 'run',
  parts: {
    etiological: { name: 'T1: Etiological', unit: '%' },
    entity: { name: 'T2: Entity', unit: '%' },
    correlation: { name: 'T3: Correlation', unit: '%' },
  },
  stats: {
    forecastingMae: { name: 'T4: Forecasting MAE', unit: 'score', better: 'lower' },
    inputTokens: { name: 'Total Input Tokens', unit: 'millions', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Table 1:\s*Model comparison on four tasks/,
      /Figure 4:|5\.2\s+Zero-Shot/,
      5000,
    );
    const rows: LeaderboardRow[] = [];
    let parentModel = '';
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:Proprietary Models|Open-Source Models|Time Series LMs|Time Series RMs|Spatio-Temporal RMs)\s+)?([A-Za-z-][A-Za-z0-9.\-+ ()]*?)\s+(Text|Image|TS Encoder)\s+(\d+\.\d+)†?\s+(\d+\.\d+)\s+(\d+\.\d+)†?\s+(\d+\.\d+)\s+(\d+\.\d+)†?\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawLabel = m[1].trim();
      const prompting = m[2].trim();
      if (isRefRow(rawLabel)) continue;

      let modelName: string;
      let isFinetune = false;
      if (/^-\s*(SFT(?:\+S-GRPO)?)$/.test(rawLabel)) {
        const suffix = rawLabel.replace(/^-\s*/, '').trim();
        modelName = `${parentModel} (${suffix})`;
        isFinetune = true;
      } else {
        modelName = guardSnapshot(MODEL_MAP[rawLabel] ?? rawLabel);
        parentModel = modelName;
      }

      const t1Acc = Number(m[3]);
      const t1Tok = Number(m[4]);
      const t2Acc = Number(m[5]);
      const t2Tok = Number(m[6]);
      const t3Acc = Number(m[7]);
      const t3Tok = Number(m[8]);
      const t4Mae = Number(m[9]);
      const t4Tok = Number(m[10]);
      const cost = Number(m[11]);

      const setting =
        !isFinetune && (prompting === 'Text' || prompting === 'Image')
          ? `${prompting.toLowerCase()} prompt`
          : undefined;

      rows.push({
        model: modelName,
        ...(setting ? { setting } : {}),
        score: round((t1Acc + t2Acc + t3Acc) / 3, 2),
        cost,
        metrics: {
          etiological: t1Acc,
          entity: t2Acc,
          correlation: t3Acc,
          forecastingMae: t4Mae,
          inputTokens: round(t1Tok + t2Tok + t3Tok + t4Tok, 2),
        },
      });
    }
    if (rows.length < 12) throw new Error('ST-Bench Table 1 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
