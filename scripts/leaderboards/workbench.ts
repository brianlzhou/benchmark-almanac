// The LaTeXML grid omits these results. Verify the entire reviewed HTML before replaying them.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
const board: Leaderboard = {
  ...{
    benchmark: 'workbench',
    url: 'https://arxiv.org/abs/2405.00823',
    feed: 'https://arxiv.org/html/2405.00823',
    terms: 'Results from Tables 5–7, §4.3, §4.4 of arXiv:2405.00823. The paper lists CC BY 4.0.',
    static: 'paper',
    headline:
      'Table 5 gives the percentage of 690 tasks with the exact expected outcome under ReAct. Section 4.4 reports a separate GPT-4 retry setting.',
    parts: {
      domain1: { name: 'Analytics', unit: '%', better: 'higher', group: 'Domain' },
      domain2: { name: 'Calendar', unit: '%', better: 'higher', group: 'Domain' },
      domain3: { name: 'CRM', unit: '%', better: 'higher', group: 'Domain' },
      domain4: { name: 'Email', unit: '%', better: 'higher', group: 'Domain' },
      domain5: { name: 'Project management', unit: '%', better: 'higher', group: 'Domain' },
      domain6: { name: 'Multi-domain', unit: '%', better: 'higher', group: 'Domain' },
      singleDomain: { name: 'Single-domain average', unit: '%', better: 'higher', group: 'Domain' },
      action0: { name: 'No actions', unit: '%', better: 'higher', group: 'Required actions' },
      action1: { name: 'One or more actions', unit: '%', better: 'higher', group: 'Required actions' },
      action2: { name: 'Two or more actions', unit: '%', better: 'higher', group: 'Required actions' },
    },
    stats: {
      effects1: { name: 'Side effects · Analytics', unit: '%', better: 'lower' },
      effects2: { name: 'Side effects · Calendar', unit: '%', better: 'lower' },
      effects3: { name: 'Side effects · CRM', unit: '%', better: 'lower' },
      effects4: { name: 'Side effects · Email', unit: '%', better: 'lower' },
      effects5: { name: 'Side effects · Project management', unit: '%', better: 'lower' },
      effects6: { name: 'Side effects · Multi-domain', unit: '%', better: 'lower' },
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(board.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== '96601ae01fe7ae218e2c60e298f6ba4f1b0329f72783637ef6460d64bc77cb89'
    )
      throw Error('Paper changed. Review the published results again.');
    return [
      { model: 'GPT-4 (snapshot unspecified)', score: 49.0, setting: 'ReAct, required toolkits' },
      { model: 'GPT-3.5 (snapshot unspecified)', score: 14.0, setting: 'ReAct, required toolkits' },
      { model: 'Claude-2 (snapshot unspecified)', score: 23.0, setting: 'ReAct, required toolkits' },
      { model: 'Llama2-70B (ReAct, variant unspecified)', score: 3.0, setting: 'ReAct, required toolkits' },
      { model: 'Mixtral-8x7B (ReAct, variant unspecified)', score: 20.0, setting: 'ReAct, required toolkits' },
      {
        model: 'GPT-4 (snapshot unspecified)',
        score: 43.0,
        setting: 'ReAct, all 26 tools',
        metrics: {
          action0: 75.0,
          action1: 36.0,
          action2: 18.0,
          singleDomain: 43,
          domain1: 39.0,
          effects1: 54.0,
          domain2: 65.0,
          effects2: 22.0,
          domain3: 23.0,
          effects3: 6.0,
          domain4: 48.0,
          effects4: 6.0,
          domain5: 39.0,
          effects5: 4.0,
          domain6: 40.0,
          effects6: 29.0,
        },
      },
      {
        model: 'Mixtral-8x7B (ReAct, variant unspecified)',
        score: 16.0,
        setting: 'ReAct, all 26 tools',
        metrics: { action0: 77.0, action1: 2.0, action2: 1.0 },
      },
      {
        model: 'GPT-4 (snapshot unspecified)',
        score: 49,
        setting: 'ReAct, all 26 tools, up to five retries at temperature 0.5 after an initial temperature of 0',
      },
    ];
  },
};
export default board;
