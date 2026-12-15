import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2504.14128';

function check(ok: unknown, msg = 'TALES paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function num(s: string): number {
  const t = s.replace(/§/g, '').trim();
  check(/^\d+(?:\.\d+)?$/.test(t), `TALES unexpected number: ${s}`);
  return Number(t);
}

function parseModel(raw: string): { model: string; setting?: string; trials: number } {
  const usesActionTool = raw.includes('∗') || raw.includes('*');
  const oneSeed = raw.includes('†');
  let name = raw.replace(/[∗*†]/g, '').replace(/\s+/g, ' ').trim();
  const settings: string[] = [];
  const pm = /^(.+?)\s*\((thinking|low|medium|high|1024)\)$/.exec(name);
  if (pm) {
    name = pm[1].trim();
    settings.push(pm[2] === '1024' ? '1024-token thinking' : pm[2]);
  }
  if (usesActionTool) settings.push('action tool');
  return {
    model: name,
    ...(settings.length ? { setting: settings.join(', ') } : {}),
    trials: oneSeed ? 1 : 5,
  };
}

const board: Leaderboard = {
  benchmark: 'tales-suite',
  static: 'paper',
  url: `${feed}#A1.T4`,
  feed,
  terms: PAPER_TERMS,
  aliases: {
    'Llama-3.1-405B-Instruct': 'llama-3-1-405b',
    'Mistral-Large-Instruct-2407': 'mistral-large-2-jul-2024',
    'Mixtral-8x22B-Instruct-v0.1': 'mixtral-8x22b',
    'Llama-3.2-1B-Instruct': 'llama-3-2-1b',
    'Phi-4-mini-instruct': 'phi-4-mini',
    'Phi-3.5-mini-instruct': 'phi-3-5-mini',
  },
  headline: 'Total TALES score (%) averaging normalized task success across all five canonical text-adventure frameworks (122 games, 5 seeds / 610 trajectories, except 1 seed for claude-fable-5, Appendix Table 4). The 100-step walkthrough reference (81.5%) is excluded.',
  parts: {
    textWorld: { name: 'TextWorld', unit: '%', group: 'Framework' },
    textWorldExpress: { name: 'TextWorldExpress', unit: '%', group: 'Framework' },
    alfWorld: { name: 'ALFWorld', unit: '%', group: 'Framework' },
    scienceWorld: { name: 'ScienceWorld', unit: '%', group: 'Framework' },
    jericho: { name: 'Jericho', unit: '%', group: 'Framework' },
  },
  stats: {
    failures: { name: 'Avg. RL + SA failures per game', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('TALES') && html.includes('610 canonical trajectories'));
    const fig = /<figure\b[^>]*\bid="A1\.T4"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(fig, 'TALES Table 4 missing');
    const g = grid(flatPaperTables(fig[1])[0]);
    check(g.length === 78 && g[0].length === 8, `TALES Table 4 shape ${g.length}x${g[0]?.length}`);
    check(g[0].join('|') === 'Model|TextWorld|TextWorldExpress|ALFWorld|ScienceWorld|Jericho|TALES Score|Avg. RL + SA Failures per Game');
    check(g[77][0].startsWith('Walkthrough score'));

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i <= 76; i++) {
      const r = g[i];
      const { model, setting, trials } = parseModel(r[0]);
      const [textWorld, textWorldExpress, alfWorld, scienceWorld, jericho, score, failures] = r.slice(1).map(num);
      check(score <= 100 && textWorld <= 100 && textWorldExpress <= 100 && alfWorld <= 100 && scienceWorld <= 100 && jericho <= 100);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        trials,
        score,
        metrics: { textWorld, textWorldExpress, alfWorld, scienceWorld, jericho, failures },
      });
    }
    return checked(rows, 76);
  },
};

export default board;
