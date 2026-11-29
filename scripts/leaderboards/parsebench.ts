// ParseBench (LlamaIndex). parsebench.ai loads leaderboard.csv from the run-llama/ParseBench repository
// (Apache-2.0): per parser or model its category, Overall score (0 to 100) and cost per page. Overall is
// the score. Cost_Per_Page is in US cents (the page divides it by 100 and shows "0.4¢ / page"), so the cost
// per task (one page) is Cost_Per_Page / 100 dollars. Vision-language model rows are named "Maker Model (Setting)", such as "OpenAI GPT-5 Mini
// (Reasoning Minimal)" or "Anthropic Opus 4.6". The maker is dropped (Anthropic tiers get "Claude" back)
// and the setting is kept. Parser products (LlamaParse, IDP and startup APIs) have no model in the
// registry and stay unmatched. The five scored dimensions are parts. Category costs are dollars per page.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { withKaggle } from '../lib/boards/kaggle.ts';

const FEED = 'https://raw.githubusercontent.com/run-llama/ParseBench/main/leaderboard.csv';

const parts = {
  Tables: 'Tables', Charts: 'Charts', Content_Faithfulness: 'Content Faithfulness',
  Semantic_Formatting: 'Semantic Formatting', Visual_Grounding: 'Visual Grounding',
};
const board: Leaderboard = {
  benchmark: 'parsebench',
  url: 'https://parsebench.ai',
  feed: `${FEED} (Overall)`,
  terms: 'Repository file in run-llama/ParseBench, licensed Apache-2.0.',
  parts,
  stats: {
    Cost_Charts_USD: { name: 'Charts cost per page', unit: 'usd', better: 'lower' },
    Cost_Tables_USD: { name: 'Tables cost per page', unit: 'usd', better: 'lower' },
    Cost_Text_USD: { name: 'Text cost per page', unit: 'usd', better: 'lower' },
    Cost_Layout_USD: { name: 'Layout cost per page', unit: 'usd', better: 'lower' },
  },
  verified: 'The ParseBench leaderboard marks this entry as verified.',
  aliases: {},
  async fetch() {
    const rows: LeaderboardRow[] = [];
    for (const r of parseCsv(await fetchText(FEED))) {
      const score = Number(r.Overall);
      if (!r.Provider || !Number.isFinite(score)) continue;
      let name = r.Provider.trim();
      const paren = name.match(/\s*\(([^()]+)\)$/);
      if (paren) name = name.slice(0, paren.index).trim();
      if (/^VLM/.test(r.Category)) {
        name = name.replace(/^(OpenAI|Google|xAI|Meta|Mistral|Alibaba|Moonshot|DeepSeek)\s+/, '');
        name = name.replace(/^Anthropic\s+/, 'Claude ');
      }
      // "Reasoning Minimal", "Thinking High", "Effort Low": the level is the setting
      const level = paren?.[1].match(/(?:Reasoning|Thinking|Effort)\s+(\w+)/i)?.[1];
      const setting = level ? level.toLowerCase() : paren?.[1].toLowerCase();
      const cents = Number(r.Cost_Per_Page);
      const metrics: Record<string, number> = {};
      for (const key of [...Object.keys(parts), 'Cost_Charts', 'Cost_Tables', 'Cost_Text', 'Cost_Layout']) {
        if (r[key]?.trim() && Number.isFinite(Number(r[key]))) {
          if (key.startsWith('Cost_')) metrics[key + '_USD'] = Number(r[key]) / 100;
          else metrics[key] = Number(r[key]);
        }
      }
      const open = r.Category === 'VLM - Open Weight' ? true : r.Category === 'VLM - Proprietary' ? false : undefined;
      rows.push({ model: name, score, setting, open, verified: r.Verified === 'yes' ? true : r.Verified === 'no' ? false : undefined, metrics, cost: Number.isFinite(cents) && cents > 0 ? cents / 100 : undefined });
    }
    return rows;
  },
};
export default withKaggle(board, { owner: 'llamaindex-org', slug: 'parsebench', task: 'Score', scale: 100 });
