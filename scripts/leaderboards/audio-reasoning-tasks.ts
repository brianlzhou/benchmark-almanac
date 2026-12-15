// ART (Audio Reasoning Tasks) evaluates multimodal LLMs across nine combined audio reasoning tasks (9,000 samples).
// Table 3 reports overall Yes/No accuracy averaged over 5 runs, and Table 4 breaks down absolute accuracy per task.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  parsePdfRows,
  pdfText,
  round,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.eacl-long.42.pdf';

const TASK_KEYS = ['aa', 'atd', 'crli', 'crsi', 'sti', 'sr', 'sfc', 'tsr', 'ttlr'] as const;

function mapModel(raw: string): { model: string; setting?: string; models?: string[] } {
  const s = cleanCell(raw);
  if (/^Whisper\s*\+\s*Llama$/i.test(s)) {
    return {
      model: 'Whisper Large v3 + Llama-3.3-70B-Instruct',
      models: ['Whisper Large v3', 'Llama-3.3-70B-Instruct'],
    };
  }
  if (/^Whisper\s*\+\s*Qwen$/i.test(s)) {
    return {
      model: 'Whisper Large v3 + Qwen3-32B',
      models: ['Whisper Large v3', 'Qwen3-32B'],
    };
  }
  if (/^Qwen2-Audio\s*\(zero-shot\)$/i.test(s)) {
    return { model: 'Qwen2-Audio-7B-Instruct', setting: 'Zero-shot' };
  }
  if (/^Qwen2-Audio\s*\(one-shot,\s*same template\)$/i.test(s)) {
    return { model: 'Qwen2-Audio-7B-Instruct', setting: 'One-shot, same template' };
  }
  if (/^Qwen2-Audio\s*\(one-shot,\s*different template\)$/i.test(s)) {
    return { model: 'Qwen2-Audio-7B-Instruct', setting: 'One-shot, different template' };
  }
  if (/^Ultravox\s+v0\.4\.1$/i.test(s)) return { model: 'Ultravox-v0.4.1-Llama3.1-8B' };
  if (/^Ultravox\s+v0\.6$/i.test(s)) return { model: 'Ultravox-v0.6-Llama3.3-70B' };
  return { model: guardSnapshot(s) };
}

function parseTable4(section: string): Map<string, Record<string, number>> {
  const out = new Map<string, Record<string, number>>();
  const lines = section.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trimEnd();
    const m = trimmed.match(/^\s*(.{2,45}?)\s{2,}((?:0\.\d{3}\s+){8}0\.\d{3})\s*$/);
    if (!m) continue;
    let label = cleanCell(m[1]);
    if (/^Average$/i.test(label)) continue;
    const next = (lines[i + 1] ?? '').trim();
    if (/^\(.+\)$/.test(next)) {
      label = `${label} ${next}`;
      i++;
    }
    const vals = m[2].trim().split(/\s+/).map((x) => round(Number(x) * 100, 2));
    const entry = mapModel(label);
    const key = `${entry.model}|${entry.setting ?? ''}`;
    out.set(key, Object.fromEntries(TASK_KEYS.map((k, idx) => [k, vals[idx]])));
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'audio-reasoning-tasks',
  static: 'paper',
  url: 'https://aclanthology.org/2026.eacl-long.42/',
  feed: FEED,
  terms: 'Tables 3 and 4 from the ART EACL 2026 paper (ACL Anthology, CC BY 4.0).',
  parts: {
    aa: { name: 'Audio Arithmetics', unit: '%' },
    atd: { name: 'Audio Transformation Detection', unit: '%' },
    crli: { name: 'Cross-Recording Language Identification', unit: '%' },
    crsi: { name: 'Cross-Recording Speaker Identification', unit: '%' },
    sti: { name: 'Selective Text Inference', unit: '%' },
    sr: { name: 'Sound Reasoning', unit: '%' },
    sfc: { name: 'Speech Features Comparison', unit: '%' },
    tsr: { name: 'Text and Sound Reasoning', unit: '%' },
    ttlr: { name: 'Text and Temporal Localization Reasoning', unit: '%' },
  },
  stats: {
    relevantRate: { name: 'Relevant response rate', unit: '%', better: 'higher' },
    relativeAccuracy: {
      name: 'Relative accuracy',
      unit: '%',
      better: 'higher',
      note: 'Accuracy computed only on relevant Yes or No responses.',
    },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec3 = sliceBetween(text, /Table 3:\s*Results of model evaluation on the ART benchmark using Yes\/No approach\./, /ume changes\.|4\s+Experiments/, 5000);
    const sec4 = sliceBetween(text, /Table 4:\s*Absolute accuracy per task on the ART benchmark using Yes\/No approach\./, /system used Llama-3\.3|4\.3\s+Descriptive/, 6000);
    const t4 = parseTable4(sec4);
    const parsed3 = parsePdfRows(sec3, { minNums: 3, maxNums: 3 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed3) {
      const { model, setting, models } = mapModel(r.label);
      const [relevantRate, absAcc, relAcc] = r.nums;
      const taskMetrics = t4.get(`${model}|${setting ?? ''}`) ?? {};
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        ...(models ? { models } : {}),
        trials: 5,
        score: round(absAcc * 100, 2),
        metrics: {
          ...taskMetrics,
          relevantRate: round(relevantRate, 2),
          relativeAccuracy: round(relAcc * 100, 2),
        },
      });
    }
    if (rows.length < 8) throw new Error(`audio-reasoning-tasks: expected >= 8 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
