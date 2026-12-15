// All independently verified entries from the official Space. The community
// table also includes these entries, unverified uploads, and test entries.
// Keep the Almanac's existing Table 2 aggregate and the publisher's rank
// separately. The verification date is not the date of a submitted run.
import type { Leaderboard } from './types.ts';
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://uii-ai-medvidbench-leaderboard.hf.space/config';
const headers = ['Rank', 'Model', 'Team', 'CVS_acc', 'NAP_acc', 'SA_acc', 'STG_mIoU', 'TAG_mIoU@0.3',
  'TAG_mIoU@0.5', 'DVC_F1', 'DVC_llm', 'VS_llm', 'RC_llm', 'Verified'];
type Component = { type: string; props: { value: unknown } };
const board: Leaderboard = {
  benchmark: 'medvidbench', url: 'https://huggingface.co/spaces/UII-AI/MedVidBench-Leaderboard', feed,
  terms: 'The authors publish these independently verified scores on their public Hugging Face Space. The original 14 are in Table 2 of arXiv:2512.06581.',
  parts: {
    cvs: { name: 'CVS accuracy', group: 'Task metrics' }, nap: { name: 'NAP accuracy', group: 'Task metrics' },
    sa: { name: 'SA accuracy', group: 'Task metrics' }, stg: { name: 'STG mIoU', group: 'Task metrics' },
    tag03: { name: 'TAG mIoU@0.3', group: 'Task metrics' }, tag05: { name: 'TAG mIoU@0.5', group: 'Task metrics' },
    dvc_f1: { name: 'DVC F1', group: 'Task metrics' },
  },
  stats: {
    dvc_llm: { name: 'DVC language model judge (1–5)', unit: 'score', better: 'higher' },
    vs_llm: { name: 'VS language model judge (1–5)', unit: 'score', better: 'higher' },
    rc_llm: { name: 'RC language model judge (1–5)', unit: 'score', better: 'higher' },
    officialRank: { name: 'Official rank across all ten metrics', unit: 'count', better: 'lower' },
  },
  headline: 'The Almanac averages seven accuracy, overlap and F1 measures as percentages. The official rank uses mean rank across all ten metrics, including three judge scores.',
  verified: 'Independently evaluated by the MedVidBench maintainers',
  aliases: {
    'GPT-4.1': 'gpt-4-1', 'Qwen2.5VL-7B': 'qwen2-5-vl-7b', 'GPT-5.4': 'gpt-5-4',
    'Gemini-3.1-flash-lite': 'gemini-3-1-flash-lite', 'Qwen3.5-4B': 'qwen3-5-4b',
  },
  async fetch() {
    const { components }: { components: Component[] } = JSON.parse(await fetchText(feed));
    const official = components.flatMap(c => c.type === 'html' && typeof c.props.value === 'string' ? tables(c.props.value) : [])
      .filter(t => t[0]?.map(c => c.text).join('|') === headers.join('|'));
    if (official.length !== 1) throw new Error('MedVidBench: missing or duplicate verified leaderboard');
    const rows = official[0].slice(1).map((row, i) => {
      const [position, name, team, ...rest] = row.map(c => c.text);
      const verification = rest.pop();
      if (position.replace(/^[🥇🥈🥉]/u, '') !== String(i + 1) || !name || !team || !/^\d{4}-\d\d-\d\d$/.test(verification ?? '') ||
          rest.length !== 10 || rest.some(v => !/^\d+(?:\.\d+)?$/.test(v))) throw new Error('MedVidBench: incomplete row');
      const rates = rest.slice(0, 7).map(v => Math.round(Number(v) * 1000) / 10);
      const judges = rest.slice(7).map(Number);
      if (rates.some(x => x > 100) || judges.some(x => x < 1 || x > 5)) throw new Error('MedVidBench: invalid metrics for ' + name);
      const [cvs, nap, sa, stg, tag03, tag05, dvc_f1] = rates;
      const [dvc_llm, vs_llm, rc_llm] = judges;
      const score = Math.round(rates.reduce((a, b) => a + b, 0) * 100 / 7) / 100;
      const clean = name.replace(/\*$/, '');
      const model = clean === 'Qwen3VL-4B' ? 'Qwen3-VL-4B (variant unspecified)' :
        clean === 'Gemini-2.5-Flash' ? 'Gemini 2.5 Flash (snapshot unspecified)' : clean;
      return { model, score, verified: true, submitter: team,
        metrics: { cvs, nap, sa, stg, tag03, tag05, dvc_f1, dvc_llm, vs_llm, rc_llm, officialRank: i + 1 } };
    });
    return checked(rows, 19);
  },
};
export default board;
