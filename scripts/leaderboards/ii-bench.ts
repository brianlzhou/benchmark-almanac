// Prefer the full site over the README's mini-leaderboard: it retains domains and sentiment.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, fetchJson } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { percent, guardRepoSnapshot } from '../lib/boards/repo-results.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = 'https://ii-bench.github.io/';
const api = 'https://eval.ai/api/jobs/challenge_phase_split/5793/leaderboard/?page_size=500';
const challenge = 'https://eval.ai/web/challenges/challenge-page/2334/leaderboard/5793';
const columns = ['Life', 'Art', 'Society', 'Psychology', 'Environment', 'Others', 'Positive', 'Neutral', 'Negative'];
const board: Leaderboard = {
  benchmark: 'ii-bench',
  url: feed + '#leaderboard',
  feed,
  terms: 'The II-Bench team publishes results on GitHub Pages and runs a public challenge on EvalAI. Credit the benchmark authors and participating teams.',
  verified: 'Verified by the challenge host on EvalAI',
  // The authors identify CogVLM2 as 19B in Different Prompt Skills. The Yi
  // wrappers point to the two Yi-VL checkpoints in the linked setup guide.
  aliases: {
    'LLaVA-1.6-34B': 'llava-v1-6-34b',
    'CogVLM2-Llama3-Chat': 'cogvlm2-llama3-chat-19b',
    'InternVL-Chat-1.5': 'internvl-chat-v1-5',
    'DeepSeek-VL-Chat-7B': 'deepseek-vl-7b-chat',
    'Yi-VL-6B-Chat': 'yi-vl-6b',
    'Yi-VL-34B-Chat': 'yi-vl-34b',
  },
  headline: 'The leaderboard reports overall multiple-choice accuracy, with separate breakdowns by domain and emotional polarity.',
  parts: Object.fromEntries(columns.map((name, i) => [name.toLowerCase(), { name, group: i < 6 ? 'Domain' : 'Emotional polarity' }])),
  async fetch() {
    const html = (await fetchText(feed)).replace(/<!--[\s\S]*?-->/g, '');
    const body = html.split('id="leaderboard"')[1]?.split('</table>')[0] ?? '';
    if (!/#e4efdc;">Open-Source/.test(body) || !/#def9cb;">Proprietary/.test(body)) throw new Error('II-Bench legend changed');
    const table = tables(body + '</table>')[0];
    if (table?.[0].map(c => c.text).join('|') !== ['Reset', 'Overall', ...columns].join('|')) throw new Error('II-Bench columns changed');
    const colors = [...body.matchAll(/<tr\b([^>]*)>/gi)].slice(1).map(m => m[1].match(/background-color:\s*#([a-f0-9]+)/i)?.[1]);
    const rows: LeaderboardRow[] = [];
    for (const [i, row] of table.slice(1).entries()) {
      const [label, score, ...parts] = row.map(c => c.text);
      if (/^Human_(avg|best)$/.test(label)) continue;
      if (parts.length !== columns.length || !['def9cb', 'e4efdc'].includes(colors[i] ?? '')) throw new Error('II-Bench row changed');
      rows.push({ model: guardRepoSnapshot(label), open: colors[i] === 'e4efdc', score: percent(score),
        metrics: Object.fromEntries(columns.map((name, j) => [name.toLowerCase(), percent(parts[j])])) });
    }
    checkedRows(rows, 21, 'II-Bench site');

    // EvalAI test split 5793 supplies a higher-precision copy of the host's
    // Claude baseline and independent participant submissions. A participant's
    // free-text method is insufficient to attribute a result to a catalog model.
    type Entry = {
      challenge_phase_split: number; submission__id: number; submission__method_name: string;
      submission__participant_team__team_name: string; submission__submitted_at: string;
      submission__is_verified_by_host: boolean; submission__is_public: boolean;
      submission__is_baseline: boolean; error: unknown; leaderboard__schema: { labels: string[] };
      result: number[];
    };
    type Page = { count: number; next: string | null; results: Entry[] };
    const seen = new Set<string>();
    const ids = new Set<number>();
    let next: string | null = api;
    let merged = false;
    while (next) {
      if (seen.has(next) || !next.startsWith(api.split('?')[0] + '?')) throw new Error('II-Bench pagination changed');
      seen.add(next);
      const page: Page = await fetchJson(next);
      if (!page.next && ids.size + page.results.length !== page.count) throw new Error('II-Bench page incomplete');
      for (const e of page.results) {
        const id = e.submission__id;
        if (!Number.isInteger(id) || ids.has(id) || e.challenge_phase_split !== 5793) throw new Error('II-Bench submission changed');
        ids.add(id);
        if (!e.submission__is_public || e.error) continue;
        if (e.leaderboard__schema.labels.join('|') !== ['Overall', ...columns].join('|') || e.result.length !== columns.length + 1
          || e.result.some(x => !Number.isFinite(x) || x < 0 || x > 100)) throw new Error('II-Bench result changed');
        const submitter = e.submission__participant_team__team_name;
        const method = e.submission__method_name?.trim();
        const row: LeaderboardRow = {
          model: 'II-Bench submission ' + id + (method ? ' (' + method + ')' : ''),
          score: e.result[0], date: e.submission__submitted_at.slice(0, 10),
          metrics: Object.fromEntries(columns.map((name, i) => [name.toLowerCase(), e.result[i + 1]])),
          submitter, verified: e.submission__is_verified_by_host, link: challenge,
        };
        if (id === 455107) {
          const i = rows.findIndex(r => r.model === guardRepoSnapshot(method));
          if (i < 0 || !e.submission__is_baseline || !row.verified || submitter !== 'II-Bench'
            || method !== 'Claude 3.5 sonnet' || row.date !== '2024-06-25'
            || [rows[i].score, ...Object.values(rows[i].metrics!)].some((v, j) => v !== Number(e.result[j].toFixed(1))))
            throw new Error('II-Bench baseline differs between the two boards');
          // The June 25 host submission predates the October 2024 Sonnet update.
          rows[i] = { ...row, model: method, open: rows[i].open };
          merged = true;
        } else rows.push(row);
      }
      next = page.next;
    }
    if (!merged) throw new Error('II-Bench host entry missing');
    return checkedRows(rows, 26, 'II-Bench');
  },
};
export default board;
