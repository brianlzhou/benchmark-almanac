// MMLU-Redux (Gema et al., 2024): official CSV published in the authors' MMLU-Redux-EDA Space.
// Headline score is exact-match accuracy (%) on verified-OK items across all 30 annotated subjects
// (row "All,OK"), with All/Overall, All/Erroneous, and per-subject OK accuracies in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const URL = 'https://huggingface.co/spaces/edinburgh-dawg/MMLU-Redux-EDA';
const FEED = 'https://huggingface.co/spaces/edinburgh-dawg/MMLU-Redux-EDA/raw/main/data/concat_all_subjects_EM_per_error.csv';

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cur += ch;
    } else if (ch === '"') {
      inQ = true;
    } else if (ch === ',') {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

const SUBJECTS = [
  'Anatomy', 'Astronomy', 'Business ethics', 'Clinical knowledge', 'College chemistry',
  'College computer_science', 'College mathematics', 'College medicine', 'College physics',
  'Conceptual physics:', 'Econometrics', 'Electrical engineering', 'Formal logic', 'Global facts',
  'High school chemistry', 'High school geography', 'High school macroeconomics', 'High school mathematics',
  'High school physics', 'High school statistics', 'High school US history', 'Human aging',
  'Logical fallacies', 'Machine learning', 'Miscellaneous', 'Philosophy', 'Professional accounting',
  'Professional law', 'Public relations', 'Virology',
] as const;

const SUBJECT_KEY = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

const SUBJECT_LABEL = (s: string) => s.replace(/_/g, ' ').replace(/:$/, '');

const board: Leaderboard = {
  benchmark: 'mmlu-redux',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'The MMLU-Redux authors publish this public results CSV in their Hugging Face Space. The almanac credits and links the authors.',
  headline: 'Exact-match accuracy (%) on verified-correct (OK) items across all 30 annotated subjects of MMLU-Redux.',
  aliases: {
    'Claude 3 Opus (20240229)': 'claude-3-opus',
    'GPT-4o (2024-05-13)': 'gpt-4o-may-2024',
    'GPT-4 (0613)': 'gpt-4-jun-2023',
    'GPT-4 Turbo (1106 preview)': 'gpt-4-turbo-nov-2023',
    'Llama 3 (70B)': 'llama-3-70b',
    'PaLM-2 (Unicorn)': 'palm-2-l',
    'Mixtral (8x22B)': 'mixtral-8x22b',
    'Gemini 1.5 Flash (0514 preview)': 'gemini-1-5-flash-may-2024',
  },
  parts: {
    allOverall: { name: 'All items (Overall)', group: 'Summary' },
    allErroneous: { name: 'Erroneous items', group: 'Summary' },
    ...Object.fromEntries(SUBJECTS.map((s) => [`subj_${SUBJECT_KEY(s)}`, { name: SUBJECT_LABEL(s), group: 'Subject' }])),
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = await fetchText(FEED);
    const lines = csv.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 4) throw new Error('MMLU-Redux CSV too short');
    const header = parseCsvLine(lines[0]);
    const modelNames = header.slice(2);
    if (modelNames.length < 5) throw new Error('MMLU-Redux CSV missing model columns');

    const byModel = modelNames.map((model) => ({ model, score: NaN, metrics: {} as Record<string, number> }));
    for (const line of lines.slice(1)) {
      const cols = parseCsvLine(line);
      const subject = cols[0];
      const cond = cols[1];
      if (!subject || !cond) continue;
      for (let i = 0; i < modelNames.length; i++) {
        const val = Number(cols[i + 2]);
        if (!Number.isFinite(val)) continue;
        const pct = val * 100;
        if (subject === 'All' && cond === 'OK') {
          byModel[i].score = pct;
        } else if (subject === 'All' && cond === 'Overall') {
          byModel[i].metrics.allOverall = pct;
        } else if (subject === 'All' && cond === 'Erroneous') {
          byModel[i].metrics.allErroneous = pct;
        } else if (subject !== 'All' && cond === 'OK') {
          byModel[i].metrics[`subj_${SUBJECT_KEY(subject)}`] = pct;
        }
      }
    }

    const rows: LeaderboardRow[] = byModel
      .filter((r) => Number.isFinite(r.score))
      .map((r) => ({
        model: r.model,
        score: r.score,
        metrics: r.metrics,
      }));
    if (rows.length < 8) throw new Error(`Expected at least 8 MMLU-Redux rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
