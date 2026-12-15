import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.1230.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2507.04415';

export default {
  benchmark: 'moments-tom',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MoMentS (ACL Anthology 2025.findings-emnlp.1230, Table 3), licensed under CC BY 4.0.',
  parts: {
    full_window: { name: 'Full Window [t0, tj]', group: 'Context', unit: '%', better: 'higher' },
    focused_baseline: { name: 'Focused (Transcript Only)', group: 'Ablation', unit: '%', better: 'higher' },
    full_baseline: { name: 'Full (Transcript Only)', group: 'Ablation', unit: '%', better: 'higher' },
    video_audio_focused: { name: 'Focused (Video + Audio)', group: 'Modality', unit: '%', better: 'higher' },
    video_audio_full: { name: 'Full (Video + Audio)', group: 'Modality', unit: '%', better: 'higher' },
  },
  headline:
    'Focused-context ([ti, tj]) accuracy (%) from Table 3 of the MoMentS paper (ACL Anthology 2025.findings-emnlp.1230), using Video + Transcript (VT) for Video and Audiovisual LLMs (with native Video + Audio scores in parts) and Audio only for Speech LLMs. Human rows are excluded.',
  aliases: {
    'LLaVA-Video-7B': 'llava-video-7b-qwen2',
    'InternVL2.5 8B': 'internvl2-5-8b',
    'LongVA-7B-DPO': 'longva-7b',
    'Qwen2.5 VL 7B': 'qwen2-5-vl-7b',
    'LLaVA-Video-72B': 'llava-video-72b-qwen2',
    'InternVL2.5 78B': 'internvl2-5-78b',
    'Qwen2.5-Omni-7B': 'qwen2-5-omni-7b',
    'MiniCPM-o 2.6 (8B)': 'minicpm-o-2-6',
    'Kimi-Audio-7B': 'kimi-audio-7b-instruct',
    'Qwen2-Audio-7B': 'qwen2-audio-7b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+\[t0\s*,\s*tj\s*\]\s+\[ti\s*,\s*tj\s*\]/i,
      /Table 3:\s*Accuracy of different models on/i,
      5000,
    );
    const byModel = new Map<string, LeaderboardRow>();
    let avBlock = 0; // 0 = Video / AV-VT, 1 = AV-VA
    for (const line of sec.split(/\r?\n/)) {
      if (/\bA\s+VA\s+A\s+VA\b/.test(line)) {
        avBlock = 1;
        continue;
      }
      const m4 = line.match(
        /[●▲]\s+([A-Za-z0-9.\- ()]+?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+\([^)]+\)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+\([^)]+\)\s*$/,
      );
      if (m4) {
        const model = guardSnapshot(cleanCell(m4[1]));
        const fullBase = Number(m4[2]);
        const fullMm = Number(m4[3]);
        const focBase = Number(m4[4]);
        const focMm = Number(m4[5]);
        if (line.includes('▲') && avBlock === 1) {
          const existing = byModel.get(model);
          if (existing) {
            existing.metrics = {
              ...(existing.metrics ?? {}),
              video_audio_focused: focMm,
              video_audio_full: fullMm,
            };
          }
        } else {
          byModel.set(model, {
            model,
            setting: 'Video + Transcript',
            score: focMm,
            metrics: {
              full_window: fullMm,
              focused_baseline: focBase,
              full_baseline: fullBase,
            },
          });
        }
        continue;
      }
      const m3 = line.match(
        /▲\s+([A-Za-z0-9.\- ()]+?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+\([^)]+\)\s*$/,
      );
      if (m3) {
        const model = guardSnapshot(cleanCell(m3[1]));
        const fullBase = Number(m3[2]);
        const focBase = Number(m3[3]);
        const focMm = Number(m3[4]);
        if (avBlock === 1) {
          const existing = byModel.get(model);
          if (existing) {
            existing.metrics = {
              ...(existing.metrics ?? {}),
              video_audio_focused: focMm,
            };
          }
        } else {
          byModel.set(model, {
            model,
            setting: 'Video + Transcript',
            score: focMm,
            metrics: {
              focused_baseline: focBase,
              full_baseline: fullBase,
            },
          });
        }
        continue;
      }
      const m2 = line.match(/▼\s+([A-Za-z0-9.\- ()]+?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/);
      if (m2) {
        const model = guardSnapshot(cleanCell(m2[1]));
        const fullA = Number(m2[2]);
        const focA = Number(m2[3]);
        byModel.set(model, {
          model,
          setting: 'Audio only',
          score: focA,
          metrics: {
            full_window: fullA,
          },
        });
      }
    }
    const rows = [...byModel.values()];
    if (rows.length !== 11) throw new Error(`moments-tom: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
