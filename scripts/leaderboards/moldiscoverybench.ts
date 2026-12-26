// The report names the harnesses in Table B1 and the actual builds in Table B2.
// Appendix B.6 describes a separate December rerun. It has no rating.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { aggregates, fixedTables, terms } from '../lib/boards/sii.ts';
import { bodyHooks } from '../lib/util.ts';
import { text, type Cell } from '../lib/html.ts';

const url = 'https://scienceintelligence.org/bio';
const profiles: Record<string, [id: string, harness: string, setting: string]> = {
  'GPT 6.3 Astra': ['gpt-6-3-astra', 'Codex', 'gpt-6.3-astra'],
  'Muse Wonder 1.0': ['muse-wonder-full', 'Muse Code', 'muse-wonder-full-1.0'],
  'Claude Sonnet 5.5': ['claude-sonnet-5-5', 'Antigravity CLI', 'high effort'],
  'Gemini 4 Carbon': ['gemini-4-carbon', 'Antigravity CLI', 'high effort'],
  'Gemini 4 Hydrogen': ['gemini-4-hydrogen', 'Antigravity CLI', 'xhigh effort'],
  'Gemini 4 Neon': ['gemini-4-neon', 'Antigravity CLI', 'xhigh effort'],
  'Kimi K3.1 Pro': ['kimi-k3-1-pro', 'Claude Code', 'build 261024'],
  'DeepSeek v4.1 Flash': ['deepseek-v4-1-flash-1017', 'Claude Code', 'build 261017'],
  'GLM 5.4': ['glm-5-4', 'Claude Code', 'build 261123'],
};

export function molDiscoveryRatings([header, ...body]: Cell[][]): LeaderboardRow[] {
  const names = ['#', 'Agent', 'SII anchor = 1000', '95% interval', 'Cleared of 100', 'Timed out of 100 runs'];
  if (header?.map(c => c.text).join('|') !== names.join('|') || body.length !== Object.keys(profiles).length)
    throw new Error('MolDiscoveryBench: report layout changed');
  const seen = new Set<string>();
  let last = Infinity;
  return body.map((row, i) => {
    if (row.length !== names.length || row[0].text !== String(i + 1))
      throw new Error('MolDiscoveryBench: malformed row');
    const model = text(row[1].html.match(/<span class="model">([^<]+)<\/span>/)?.[1] ?? '');
    if (!Object.hasOwn(profiles, model) || seen.has(model)) throw new Error('MolDiscoveryBench: review participant');
    seen.add(model);
    const [, harness, setting] = profiles[model];
    const [elo, interval, passes, rate] = row.slice(2).map(c => c.text);
    const bounds = interval.match(/^(\d+)–(\d+)$/);
    if (!bounds || !/^\d+$/.test(elo) || !/^\d+$/.test(passes) || !/^\d+%$/.test(rate))
      throw new Error('MolDiscoveryBench: missing or malformed result');
    const score = Number(elo), low = Number(bounds[1]), high = Number(bounds[2]);
    const cleared = Number(passes), timeout = Number(rate.slice(0, -1));
    if (!Number.isSafeInteger(high) || low > score || score > high || high <= low || score > last || cleared > 100 || timeout > 100)
      throw new Error('MolDiscoveryBench: inconsistent rating or count');
    last = score;
    return { model, harness, setting, score, low, high, trials: 1, metrics: { cleared, timeout } };
  });
}

const board: Leaderboard = {
  benchmark: 'moldiscoverybench', url, feed: url, terms, static: 'paper',
  headline: 'The authors rate nine systems on the 98 tasks where scores differ, with an anchor of 1000. Counts include all 100 tasks.',
  aliases: Object.fromEntries(Object.entries(profiles).map(([name, [id]]) => [name, id])),
  aliasesOnly: true, harnesses: 'system',
  stats: {
    cleared: { name: 'Tasks cleared out of 100', unit: 'count', better: 'higher' },
    timeout: { name: 'Runs reaching the time limit', unit: '%', better: 'lower',
      note: 'The graders score the submission even if the run reaches its time limit.' },
  },
  async fetch() {
    const report = await aggregates(url, 'ratings');
    const [table] = fixedTables(report, '700cec65513e20c5d68816245c6bf579c7b4e325fd8aee6226a566d6d515fd3a');
    const rows = molDiscoveryRatings(table);
    for (const hook of bodyHooks) hook(url, report);
    return rows;
  },
};
export default board;
