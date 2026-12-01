// LibriSpeech on Hugging Face Open ASR Leaderboard. Reads the dataset's public leaderboard API for
// both test-clean (headline WER %) and test-other (kept in parts). Lower WER is better.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

interface AsrEntry {
  modelId?: string;
  value?: number | null;
  num_parameters?: number | null;
}

const URL = 'https://huggingface.co/datasets/hf-audio/open-asr-leaderboard/embed/leaderboard?leaderboard_task_id=librispeech_clean_wer';
const CLEAN_FEED = 'https://huggingface.co/api/datasets/hf-audio/open-asr-leaderboard/leaderboard?task_id=librispeech_clean_wer';
const OTHER_FEED = 'https://huggingface.co/api/datasets/hf-audio/open-asr-leaderboard/leaderboard?task_id=librispeech_other_wer';

const board: Leaderboard = {
  benchmark: 'librispeech',
  host: 'Hugging Face',
  url: URL,
  feed: `${CLEAN_FEED} (and librispeech_other_wer)`,
  terms: 'Hugging Face publishes this public Open ASR Leaderboard API. Source models and results retain their respective licenses.',
  headline: 'Word error rate (%) on LibriSpeech test-clean from Hugging Face Open ASR Leaderboard, where lower is better, with test-other WER in parts.',
  parts: {
    testOther: 'test-other WER',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [clean, other] = await Promise.all([
      fetchJson<AsrEntry[]>(CLEAN_FEED),
      fetchJson<AsrEntry[]>(OTHER_FEED),
    ]);
    const otherMap = new Map<string, number>();
    for (const r of other) {
      if (r.modelId && typeof r.value === 'number' && Number.isFinite(r.value)) {
        otherMap.set(r.modelId, r.value);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of clean) {
      if (!r.modelId || typeof r.value !== 'number' || !Number.isFinite(r.value)) continue;
      const otherWer = otherMap.get(r.modelId);
      const params = typeof r.num_parameters === 'number' && Number.isFinite(r.num_parameters) && r.num_parameters > 0
        ? Math.round((r.num_parameters / 1e9) * 1000) / 1000
        : undefined;
      rows.push({
        model: r.modelId,
        score: r.value,
        link: `https://huggingface.co/${r.modelId}`,
        ...(params !== undefined ? { params } : {}),
        ...(otherWer !== undefined ? { metrics: { testOther: otherWer } } : {}),
      });
    }
    if (rows.length < 30) throw new Error(`Expected at least 30 LibriSpeech rows on Open ASR, got ${rows.length}`);
    return rows;
  },
};
export default board;
