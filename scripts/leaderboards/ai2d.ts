// AI2D: paper Table 3 reports whole-test diagram question-answering accuracy.
// Training datasets are whole-benchmark configurations. JIG parsing scores are not QA scores.
// These rows are the paper’s static results. They will not refresh with later model evaluations.
import type { Leaderboard } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { tables, num } from '../lib/html.ts';
import { withOpenVlm } from '../lib/boards/openvlm.ts';

const FEED = "https://arxiv.org/html/1603.07396";
const board: Leaderboard = {
  benchmark: "ai2d", static: 'paper',
  url: "https://arxiv.org/html/1603.07396",
  feed: FEED,
  terms: "Public maker-published results. Robots rules checked on 2026-11-08. Scores remain credited to the source.",
  
  async fetch() {
    const t = tables(await paperHtml(FEED)).find(t => t[0]?.map(c=>c.text).join('|') === 'Method|Training set|Accuracy');
    if (!t) throw new Error('AI2D accuracy table missing');
    return t.slice(1).map(r => ({model:r[0].text, setting:`trained on ${r[1].text}`, score:num(r[2].text)!}));
  },
};

// The shared resolver otherwise guesses the newest snapshot for an undated family name.
// Preserve these board labels as unlisted entries until the source identifies a snapshot.
const readRows = board.fetch;
board.fetch = async () => (await readRows()).map(r => {
  const name = r.model.replace(/^[\w.-]+\//, '').replace(/[ _]/g, '-');
  const ambiguous = /^(?:gpt-4o|gpt-4|gpt-4-turbo|gpt-3[.-]5-turbo|claude-3[.-]5-sonnet|claude-sonnet-3[.-]5|deepseek-v3|deepseek-r1|gemini-(?:1[.-]5|2[.-]0|2[.-]5)-(?:pro|flash)(?:-preview|-exp|-thinking|-thinking-exp)?)$/i.test(name);
  return ambiguous ? {...r, model: `${r.model} (snapshot unspecified)`} : r;
});

const combined = withOpenVlm(board, {
  label: 'AI2D',
  pick: (e) => e.AI2D?.Overall,
});

// The registry gives these two OpenCompass labels one model ID. Keep the published
// CoT suffix as a setting. The plain label makes no claim about the prompting mode.
const readCombined = combined.fetch.bind(combined);
combined.fetch = async () => (await readCombined()).map((r) => {
  if (r.source !== 'opencompass' || !/^InternVL2-8B-MPO-CoT$/i.test(r.model) || r.setting === 'CoT') return r;
  return { ...r, setting: r.setting ? r.setting + ' / CoT' : 'CoT' };
});
export default combined;
