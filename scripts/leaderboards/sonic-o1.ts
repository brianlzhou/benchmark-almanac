// SONIC-O1 evaluates omni-modal audio-video models on summarization, multiple-choice QA, and temporal localization.
// Reads MAIN_RESULTS directly from app.py in vector-institute/sonic-o1-leaderboard, using MCQ accuracy (%) as the headline score.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/vector-institute/sonic-o1-leaderboard';
const FEED = `${SPACE}/raw/main/app.py`;

interface RawEntry {
  model: string;
  link?: string;
  params?: string;
  type?: string;
  summ_score?: number;
  mcq_acc?: number;
  temporal_r05?: number;
  summ_rouge?: number;
  summ_sim?: number;
  mcq_rouge?: number;
  mcq_sim?: number;
  mcq_judge?: number;
  temp_miou?: number;
  temp_mae?: number;
  temp_judge?: number;
}

const board: Leaderboard = {
  benchmark: 'sonic-o1',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space Python source, permitted for automated reading under Hugging Face robots.txt.',
  headline: 'Multiple-choice question answering accuracy (MCQ Acc., %), with temporal localization Recall@0.5, mIoU, MAE, and LLM-judge scores in metrics.',
  aliases: {
    'Qwen3-Omni': 'qwen3-omni-30b-a3b',
    'Baichuan-Omni 1.5': 'baichuan-omni-1-5',
  },
  parts: {
    temporalR05: { name: 'Temporal localization R@0.5', group: 'Task' },
    tempMiou: { name: 'Temporal localization mIoU', group: 'Task' },
  },
  stats: {
    summScore: { name: 'Summarization LLM-judge score', unit: 'score', better: 'higher', note: 'Judge rating on a 0 to 10 scale.' },
    mcqJudge: { name: 'MCQ rationale judge score', unit: 'score', better: 'higher', note: 'Judge rating on a 0 to 10 scale.' },
    tempJudge: { name: 'Temporal rationale judge score', unit: 'score', better: 'higher', note: 'Judge rating on a 0 to 10 scale.' },
    summRouge: { name: 'Summarization ROUGE-L', unit: '%', better: 'higher' },
    mcqRouge: { name: 'MCQ rationale ROUGE-L', unit: '%', better: 'higher' },
    tempMae: { name: 'Temporal localization MAE', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const py = await fetchText(FEED);
    const m = py.match(/MAIN_RESULTS\s*=\s*(\[[\s\S]*?\n\])/);
    if (!m) throw new Error('SONIC-O1 MAIN_RESULTS block not found in app.py');

    // Convert Python dict list literal safely to JSON without executing code.
    const jsonStr = m[1].replace(/,(\s*[\]}])/g, '$1');
    const entries = JSON.parse(jsonStr) as RawEntry[];

    const rows: LeaderboardRow[] = [];
    for (const r of entries) {
      if (!r.model || typeof r.mcq_acc !== 'number' || !Number.isFinite(r.mcq_acc)) continue;
      const metrics: Record<string, number> = {};
      const add = (key: string, v: number | undefined) => {
        if (typeof v === 'number' && Number.isFinite(v)) metrics[key] = v;
      };
      add('temporalR05', r.temporal_r05);
      add('tempMiou', r.temp_miou);
      add('summScore', r.summ_score);
      add('mcqJudge', r.mcq_judge);
      add('tempJudge', r.temp_judge);
      add('summRouge', r.summ_rouge);
      add('mcqRouge', r.mcq_rouge);
      add('tempMae', r.temp_mae);

      const pm = r.params?.match(/^(\d+(?:\.\d+)?)B$/i);
      const params = pm ? Number(pm[1]) : undefined;

      rows.push({
        model: guardSnapshot(r.model),
        score: r.mcq_acc,
        open: r.type ? r.type.toLowerCase() === 'open' : undefined,
        params,
        link: r.link?.trim() || undefined,
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`SONIC-O1 row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
