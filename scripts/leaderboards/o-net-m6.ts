// O-NET M6 (Thai Grade 12 national examination): five subjects evaluated by OpenThaiGPT across four 70B-class models.
// Reads the five O-NET M6 subject rows (Thai, Math, Social, Science, English) from OpenThaiGPT 1.5 72B's Hugging Face model card.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const PAGE = 'https://openthaigpt.aieat.or.th/#id-72-72-billions';
const FEED = 'https://huggingface.co/openthaigpt/openthaigpt1.5-72b-instruct/raw/main/README.md';

const SUBJECTS: { row: string; key: string; name: string }[] = [
  { row: '13_onet_m6_thai', key: 'thai', name: 'Thai' },
  { row: '14_onet_m6_math', key: 'math', name: 'Math' },
  { row: '15_onet_m6_social', key: 'social', name: 'Social' },
  { row: '16_onet_m6_science', key: 'science', name: 'Science' },
  { row: '17_onet_m6_english', key: 'english', name: 'English' },
];

const clean = (s: string) => s.replace(/\*\*/g, '').trim();

const board: Leaderboard = {
  benchmark: 'o-net-m6',
  static: 'paper',
  url: PAGE,
  feed: FEED,
  terms: 'Public Hugging Face model card published by OpenThaiGPT.',
  aliases: {
    'meta-llama/Llama-3.1-70B-Instruct': 'llama-3-1-70b',
  },
  headline: 'OpenThaiGPT reports five O-NET M6 subjects separately, so the headline is their plain mean accuracy (%).',
  parts: Object.fromEntries(SUBJECTS.map((s) => [s.key, { name: s.name, group: 'Subject' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = markdownTables(md).find((t) => t[0]?.some((c) => clean(c) === 'Exam names'));
    if (!tbl || tbl.length < 15) throw new Error('O-NET M6 exam table missing');
    const models = tbl[0].slice(1).map(clean);
    const byModel = models.map((model) => ({ model, metrics: {} as Record<string, number> }));
    for (const subj of SUBJECTS) {
      const row = tbl.find((r) => clean(r[0] ?? '') === subj.row);
      if (!row) throw new Error(`O-NET M6 missing row ${subj.row}`);
      for (let i = 0; i < models.length; i++) {
        const v = Number(clean(row[i + 1] ?? '').replace(/%$/, ''));
        if (!Number.isFinite(v)) throw new Error(`O-NET M6 invalid value for ${models[i]} on ${subj.row}`);
        byModel[i].metrics[subj.key] = v;
      }
    }
    return byModel.map(({ model, metrics }) => {
      const vals = Object.values(metrics);
      return {
        model,
        date: '2024-09-01',
        score: Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)),
        metrics,
      };
    });
  },
};

export default board;
