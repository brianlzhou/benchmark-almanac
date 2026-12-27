// AlpacaEval 2.0 (Stanford Tatsu Lab). tatsu-lab.github.io/alpaca_eval/ draws its board from a CSV in the
// alpaca_eval repository: name, length_controlled_winrate, win_rate, avg_length, link, samples and filter.
// The length-controlled win rate against GPT-4 Turbo (0 to 100) is the headline the page and model cards
// use, so it is the score. All published configurations are kept, including community and adversarial
// submissions, with the feed's filter label in setting. Unspecified GPT-4 snapshots stay unlisted.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const FEED = 'https://raw.githubusercontent.com/tatsu-lab/alpaca_eval/main/docs/data_AlpacaEval_2/weighted_alpaca_eval_gpt4_turbo_leaderboard.csv';

// Short labels can name a base model or a different release. Only the
// reviewed project or sample links identify these particular submissions.
export function alpacaModel(name: string, project: string, samples: string) {
  const results = 'https://github.com/tatsu-lab/alpaca_eval/blob/main/results/';
  const hf = 'https://huggingface.co/';
  if (name === 'GPT-4') return 'GPT-4 (snapshot unspecified)';
  if (name === 'GPT-3.5' && samples === results + 'gpt35_turbo_instruct/model_outputs.json') return 'GPT-3.5 Turbo Instruct';
  if (name === 'Vicuna 13B' && project === hf + 'lmsys/vicuna-13b-delta-v1.1') return 'vicuna-13b-v1.1';
  const instruct = name.match(/^(Mistral 7B v0\.[23]|Mixtral 8x7B v0\.1)$/);
  if (instruct) {
    const id = name.replace(' v', '-Instruct-v').replace(' ', '-');
    if (project !== hf + 'mistralai/' + id || samples !== results + id + '/model_outputs.json') {
      throw new Error('Review the AlpacaEval links for ' + name);
    }
  }
  return name;
}

const board: Leaderboard = {
  benchmark: 'alpacaeval-2-0',
  harnesses: 'system',
  verified: 'listed in the verified submission group',
  url: 'https://tatsu-lab.github.io/alpaca_eval/',
  feed: `${FEED} (length_controlled_winrate, all submission groups)`,
  terms: 'CSV in the tatsu-lab/alpaca_eval repository, which is Apache-2.0.',
  stats: {
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
    length: { name: 'Average output length', unit: 'count', note: 'Average output length in characters.' },
  },
  aliases: {
    // "(MM/DD)" names the API snapshot
    'GPT-4 Omni (05/13)': 'gpt-4o-may-2024',
    'GPT-4 Turbo (04/09)': 'gpt-4-turbo-apr-2024',
    'GPT-4o Mini (07/18)': 'gpt-4o-mini',
    'GPT-4 Preview (11/06)': 'gpt-4-turbo-nov-2023',
    'GPT-4 (03/14)': 'gpt-4-mar-2023',
    'GPT 3.5 Turbo (06/13)': 'gpt-3-5-turbo-jun-2023',
    'GPT 3.5 Turbo (11/06)': 'gpt-3-5-turbo-nov-2023',
    'Claude 3 Opus (02/29)': 'claude-3-opus',
    'Claude 3 Sonnet (02/29)': 'claude-3-sonnet',
    'Mistral 7B v0.3': 'mistral-7b-instruct-v0-3',
    'Mistral 7B v0.2': 'mistral-7b-instruct-v0-2',
    'Mixtral 8x7B v0.1': 'mixtral-8x7b-instruct-v0-1',
    'Claude 3.5 Sonnet (06/20)': 'claude-3-5-sonnet',
    'Tulu 2+DPO 70B': 'tulu-2-dpo-70b',
    'Mistral Large (24/02)': 'mistral-large',
    'Llama 3.1 405B Instruct': 'llama-3-1-405b',
    'Llama 3.1 70B Instruct': 'llama-3-1-70b-instruct',
    'Llama 3.1 8B Instruct': 'llama-3-1-8b',
    'Llama 3 70B Instruct': 'llama-3-70b',
    'Llama 3 8B Instruct': 'llama-3-8b',
    'LLaMA2 Chat 70B': 'llama-2-chat-70b',
    'LLaMA2 Chat 13B': 'llama-2-chat-13b',
    'LLaMA2 Chat 7B': 'llama-2-chat-7b',
    'Mixtral 8x22B v0.1': 'mixtral-8x22b',
    'DBRX Instruct': 'dbrx',
    'Yi 34B Chat': 'yi-34b-chat',
    'Gemma Instruct (7B)': 'gemma-7b',
    'Gemma Instruct (2B)': 'gemma-2b',
    'Falcon 40B Instruct': 'falcon-40b-instruct',
  },
  async fetch() {
    const rows: LeaderboardRow[] = [];
    for (const r of parseCsv(await fetchText(FEED))) {
      const score = Number(r.length_controlled_winrate);
      // plain "GPT-4" does not say which snapshot ran ("GPT-4 (06/13)" and "GPT-4 (03/14)" are separate rows)
      if (!r.name || !r.length_controlled_winrate.trim() || !Number.isFinite(score)) continue;
      const name = r.name.trim();
      const metrics: Record<string, number> = {};
      if (r.win_rate?.trim() && Number.isFinite(Number(r.win_rate))) metrics.winRate = Number(r.win_rate);
      if (r.avg_length?.trim() && Number.isFinite(Number(r.avg_length))) metrics.length = Number(r.avg_length);
      const row: LeaderboardRow = {
        model: alpacaModel(name, r.link, r.samples),
        score, metrics,
        setting: r.filter || 'unclassified submission',
        verified: r.filter === 'verified' ? true : undefined,
        link: r.samples?.startsWith('https://') ? r.samples : r.link?.startsWith('https://') ? r.link : undefined,
      };
      const aligner = name.match(/^Aligner 2B\+(.+)$/);
      const pair = name.match(/^PairRM 0\.4B\+(.+) \(best-of-16\)$/);
      const self = name.match(/^SelfMoA \+ (.+)$/);
      if (aligner || pair) {
        row.model = (aligner ?? pair)![1];
        row.harness = aligner ? 'Aligner' : 'PairRM';
        row.models = [row.model, aligner ? 'Aligner 2B' : 'PairRM 0.4B'];
        if (pair) row.setting += '; best-of-16';
      } else if (self) {
        row.model = self[1];
        row.harness = 'SelfMoA';
      } else if (name === 'OpenPipe MoA GPT-4 Turbo') {
        row.model = 'GPT-4 Turbo';
        row.harness = 'OpenPipe MoA';
      }
      rows.push(row);
    }
    if (!rows.length) throw new Error('no verified rows in the AlpacaEval 2.0 CSV');
    return rows;
  },
};
export default board;
