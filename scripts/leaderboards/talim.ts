import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'GPT-5.5': 'GPT-5.5',
  'Claude Sonnet 4.6': 'Claude Sonnet 4.6',
  'GPT-4o': 'GPT-4o (snapshot unspecified)',
  'Gemma-3-27B': 'Gemma 3 27B',
  'Qwen-3-32B': 'Qwen3-32B',
  'DeepSeek V3': 'DeepSeek-V3 (snapshot unspecified)',
  'Llama-3.3-70B': 'Llama 3.3 70B Instruct',
  'Qwen-2.5-72B': 'Qwen2.5-72B-Instruct',
  'Qwen-3-14B': 'Qwen3-14B',
};

const SUBJECTS = ['physics', 'history', 'geography', 'math', 'law', 'chemistry', 'biology', 'literature', 'grammar'] as const;

const board: Leaderboard = {
  benchmark: 'talim',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1646/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.1646.pdf',
  terms: 'Table 2 from the TALIM paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Mean accuracy across Multiple-Choice, Matching, and Numerical Short-Answer formats on TALIM.',
  parts: {
    mcq: { name: 'Multiple-Choice', group: 'Format' },
    matching: { name: 'Matching', group: 'Format' },
    shortAnswer: { name: 'Numerical Short-Answer', group: 'Format' },
    physics: { name: 'Physics', group: 'Subject' },
    history: { name: 'History', group: 'Subject' },
    geography: { name: 'Geography', group: 'Subject' },
    math: { name: 'Mathematics', group: 'Subject' },
    law: { name: 'Law', group: 'Subject' },
    chemistry: { name: 'Chemistry', group: 'Subject' },
    biology: { name: 'Biology', group: 'Subject' },
    literature: { name: 'Literature', group: 'Subject' },
    grammar: { name: 'Grammar', group: 'Subject' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Format\s+Model\s+Phys\.\s+Hist\./, /Table\s+2:\s*Model performance/, 6000);
    const parsedRows: { name: string; vals: number[] }[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:Multiple-Choice|Matching|Numerical Short-Answer)?\s*([A-Za-z][A-Za-z0-9. -]+?)\s{2,}((?:(?:\d+\.\d+|—)\s*){9})\s*$/,
      );
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || /^(?:Format|Model|Phys|Multiple-Choice|Matching|Numerical)/i.test(name)) continue;
      const tokens = m[2].trim().split(/\s+/);
      if (tokens.length !== 9) continue;
      const vals = tokens.map((t) => (t === '—' ? Number.NaN : Number(t)));
      parsedRows.push({ name, vals });
    }

    if (parsedRows.length !== 27) {
      throw new Error(`TALIM Table 2 expected 27 rows (3 formats x 9 models), got ${parsedRows.length}`);
    }

    const byModel = new Map<string, { mcq?: number[]; matching?: number[]; shortAnswer?: number[] }>();
    parsedRows.forEach((r, idx) => {
      const entry = byModel.get(r.name) ?? {};
      if (idx < 9) entry.mcq = r.vals;
      else if (idx < 18) entry.matching = r.vals;
      else entry.shortAnswer = r.vals;
      byModel.set(r.name, entry);
    });

    const mean = (arr: number[]) => {
      const finite = arr.filter((x) => Number.isFinite(x));
      return round(finite.reduce((s, v) => s + v, 0) / finite.length, 1);
    };

    const rows: LeaderboardRow[] = [];
    for (const [name, data] of byModel) {
      if (!data.mcq || !data.matching || !data.shortAnswer) continue;
      const mcq = mean(data.mcq);
      const matching = mean(data.matching);
      const shortAnswer = mean(data.shortAnswer);
      const metrics: Record<string, number> = { mcq, matching, shortAnswer };
      SUBJECTS.forEach((subj, i) => {
        metrics[subj] = mean([data.mcq![i], data.matching![i], data.shortAnswer![i]]);
      });
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: round((mcq + matching + shortAnswer) / 3, 1),
        metrics,
      });
    }

    if (rows.length < 9) throw new Error(`TALIM Table 2 assembled only ${rows.length} models`);
    return rows;
  },
};

export default board;
