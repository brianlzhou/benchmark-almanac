// Shared reader for the Open Medical LLM Leaderboard (openlifescienceai/results) MMLU medical subject scores.
// Clones the public Hugging Face results dataset once per process so all six MMLU medical subject boards share one fetch.
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { checked } from './arxiv-span-tables.ts';

const FEED = 'https://huggingface.co/datasets/openlifescienceai/results';
const URL = 'https://huggingface.co/spaces/openlifescienceai/open_medical_llm_leaderboard';
const TERMS = 'The leaderboard publishes these results on Hugging Face under https://huggingface.co/terms-of-service.';

type SubjectEntry = { model: string; setting?: string; scores: Record<string, { acc: number; stderr?: number }> };

let cached: Promise<SubjectEntry[]> | undefined;

function loadAll(): Promise<SubjectEntry[]> {
  cached ??= (async () => {
    const dir = await mkdtemp(join(tmpdir(), 'open-medical-llm-'));
    try {
      execFileSync('git', ['clone', '--quiet', '--bare', '--depth=1', FEED, dir], {
        timeout: 90_000,
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
      });
      const read = (args: string[]) => execFileSync('git', ['--git-dir', dir, ...args], { encoding: 'utf8' });
      const files = read(['ls-tree', '-rz', '--name-only', 'HEAD'])
        .split('\0')
        .filter((p) => /(^|\/)results_[^/]+\.json$/.test(p))
        .sort();
      const byKey = new Map<string, SubjectEntry>();
      for (const file of files) {
        const data = JSON.parse(read(['show', 'HEAD:' + file]));
        const model = data.config?.model_name;
        const setting = data.config?.model_dtype || undefined;
        if (!model || !data.results) continue;
        const scores: Record<string, { acc: number; stderr?: number }> = {};
        for (const [k, v] of Object.entries(data.results as Record<string, Record<string, unknown>>)) {
          if (!k.startsWith('mmlu_')) continue;
          const acc = v?.['acc,none'];
          if (typeof acc !== 'number' || acc < 0 || acc > 1) continue;
          const se = v?.['acc_stderr,none'];
          scores[k] = { acc: Math.round(acc * 10000) / 100, ...(typeof se === 'number' ? { stderr: Math.round(se * 10000) / 100 } : {}) };
        }
        byKey.set(JSON.stringify([model, setting]), { model, setting, scores });
      }
      return [...byKey.values()];
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  })();
  return cached;
}

export function openMedicalMmluSubject(benchmark: string, taskKey: string, subjectName: string): Leaderboard {
  return {
    benchmark,
    host: 'Open Medical LLM Leaderboard',
    url: URL,
    feed: FEED,
    terms: TERMS,
    headline: `Accuracy (%) on the MMLU ${subjectName} subject from the Open Medical LLM Leaderboard.`,
    stats: {
      stderr: { name: 'Standard error', unit: '%', better: 'lower' },
    },
    async fetch(): Promise<LeaderboardRow[]> {
      const entries = await loadAll();
      const rows: LeaderboardRow[] = [];
      for (const e of entries) {
        const s = e.scores[taskKey];
        if (!s) continue;
        rows.push({
          model: e.model,
          ...(e.setting ? { setting: e.setting } : {}),
          score: s.acc,
          ...(s.stderr !== undefined ? { metrics: { stderr: s.stderr } } : {}),
        });
      }
      return checked(rows, 190);
    },
  };
}
