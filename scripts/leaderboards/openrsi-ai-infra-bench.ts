// OpenRSI-AI-Infra-Bench: 24-hour single-H100 coding-agent runs optimizing 8 SGLang-Omni speech serving
// tasks (5 TTS, 3 ASR). The headline score is the geometric mean verified speedup over the 1.0x initial
// baseline across all 8 tasks, matching the official summary table.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const SITE = 'https://openrsi.foundation/OpenRSI-AI-Infra-Bench/';
const FEED = 'https://raw.githubusercontent.com/OpenRSI-Foundation/OpenRSI-AI-Infra-Bench/main/results/main.json';

interface AgentRun {
  agent: string;
  model: string;
  reasoning_effort?: string;
  best_score: number | null;
}

interface TaskRecord {
  task_slug: string;
  task: string;
  modality: 'TTS' | 'ASR';
  agents: Record<string, AgentRun>;
}

interface MainResults {
  snapshot_date?: string;
  logs_viewer?: string;
  records: TaskRecord[];
}

const HARNESS_NAMES: Record<string, string> = {
  antigravity: 'Antigravity',
  'kimi-code': 'Kimi Code',
  'claude-code': 'Claude Code',
  dsh: 'DeepSeek Harness',
  zcode: 'ZCode',
  codex: 'Codex',
};

const TASK_KEYS: Record<string, { key: string; name: string; group: string }> = {
  'cosyvoice3-dual-mode': { key: 'cosyvoice3', name: 'CosyVoice3 (0.5B)', group: 'TTS' },
  'moss-tts-v1.5-dual-mode': { key: 'mossTts', name: 'MOSS-TTS v1.5', group: 'TTS' },
  'fish-s2-pro-dual-mode': { key: 'fishS2Pro', name: 'Fish Audio S2-Pro', group: 'TTS' },
  'qwen3-tts-0.6b-dual-mode': { key: 'qwen3Tts06b', name: 'Qwen3-TTS 0.6B', group: 'TTS' },
  'qwen3-tts-1.7b-dual-mode': { key: 'qwen3Tts17b', name: 'Qwen3-TTS 1.7B', group: 'TTS' },
  'qwen3-asr-1.7b-dual-mode': { key: 'qwen3Asr17b', name: 'Qwen3-ASR 1.7B', group: 'ASR' },
  'whisper-large-v3-dual-mode': { key: 'whisperLargeV3', name: 'Whisper Large v3', group: 'ASR' },
  'moss-transcribe-diarize-dual-mode': { key: 'mossTranscribeDiarize', name: 'MOSS-Transcribe-Diarize', group: 'ASR' },
};

const geomean = (xs: number[]) => Math.exp(xs.reduce((s, x) => s + Math.log(x), 0) / xs.length);
const round3 = (x: number) => Math.round(x * 1000) / 1000;

const board: Leaderboard = {
  benchmark: 'openrsi-ai-infra-bench',
  harnesses: 'system',
  url: SITE,
  feed: FEED,
  terms: 'OpenRSI Foundation and SGLang-Omni publish public benchmark results under an open repository license with attribution.',
  aliases: {
    'kimi-k3.1-pro-m17': 'kimi-k3-1-pro',
    'deepseek-v4.1-flash-m17': 'deepseek-v4-1-flash',
  },
  parts: {
    tts: { name: 'TTS (5 tasks)', group: 'Track' },
    asr: { name: 'ASR (3 tasks)', group: 'Track' },
    ...Object.fromEntries(Object.values(TASK_KEYS).map((t) => [t.key, { name: t.name, group: t.group }])),
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<MainResults>(FEED);
    if (!Array.isArray(data.records) || !data.records.length) throw new Error('No OpenRSI AI-Infra-Bench task records');

    const byAgent = new Map<string, { model: string; effort?: string; all: number[]; tts: number[]; asr: number[]; metrics: Record<string, number> }>();
    for (const rec of data.records) {
      const tk = TASK_KEYS[rec.task_slug];
      for (const [akey, run] of Object.entries(rec.agents ?? {})) {
        const s = typeof run.best_score === 'number' && Number.isFinite(run.best_score) && run.best_score > 0 ? run.best_score : 1.0;
        let acc = byAgent.get(akey);
        if (!acc) {
          acc = { model: run.model, effort: run.reasoning_effort, all: [], tts: [], asr: [], metrics: {} };
          byAgent.set(akey, acc);
        }
        acc.all.push(s);
        if (rec.modality === 'TTS') acc.tts.push(s);
        else acc.asr.push(s);
        if (tk) acc.metrics[tk.key] = round3(s);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [akey, acc] of byAgent) {
      if (acc.all.length !== data.records.length) continue;
      if (acc.tts.length) acc.metrics.tts = round3(geomean(acc.tts));
      if (acc.asr.length) acc.metrics.asr = round3(geomean(acc.asr));
      rows.push({
        model: acc.model,
        harness: HARNESS_NAMES[akey] ?? akey,
        setting: acc.effort,
        score: round3(geomean(acc.all)),
        date: data.snapshot_date,
        link: data.logs_viewer,
        metrics: acc.metrics,
      });
    }
    if (!rows.length) throw new Error('No complete OpenRSI AI-Infra-Bench agent rows');
    return rows;
  },
};
export default board;
