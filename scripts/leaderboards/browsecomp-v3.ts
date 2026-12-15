import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText, key } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/np-ax6-tables.ts';

const benchmark = 'browsecomp-v3';
const feed = 'https://halcyon-zhang.github.io/BrowseComp-V3/';
const sections = ['Human', 'Tool-Augmented VLMs', 'Tool-Free VLMs', 'Open-Source Agents', 'OmniSeeker (Ours)'];
const domains = ['Average', 'Science', 'Technology', 'Society', 'Culture', 'Life'];
const metricKeys = ['sci', 'tech', 'soc', 'cul', 'lif', 'processScore', ...domains.slice(1).map(d => 'process' + d)];
const shared = [
  'GPT-5.2', 'o4-mini', 'GPT-4o', 'Gemini-3-Flash-Preview', 'Claude-Sonnet-4.5', 'Doubao-Seed-1.8',
  'MiMo-V2-Flash', 'Kimi-2.5', 'Qwen3.6-Plus', 'Qwen3-VL-235B-A22B-Instruct', 'Qwen3-VL-8B-Instruct',
];
const reviewedLabels = [
  ['Browser'],
  ['GPT-5.2-Thinking', 'Gemini-3-Pro-Preview', 'Claude-Sonnet-4.5-Thinking'],
  shared,
  ['MMSearch-R1-7B', 'WebWatcher-7B', 'WebWatcher-32B', 'Vision-DeepResearch-8B'],
  shared,
];
const expected = '04f35acc92e269deb65e9ff13bdf4a827b8bc2fd4bffcee11a4a6c5cafac124f';

function percentage(raw: string): number {
  if (!/^\d{1,3}(?:\.\d+)?$/.test(raw) || Number(raw) > 100) {
    throw new Error(benchmark + ': invalid percentage ' + raw);
  }
  return Number(raw);
}

export default {
  benchmark,
  harnesses: 'system',
  url: feed + '#leaderboard',
  feed,
  terms: 'Public BrowseComp-V³ leaderboard. The original results appear in Table 2 of https://arxiv.org/html/2602.12876.',
  headline: 'Average pass@1 success rate (%) across 300 tasks in five domains. The board also reports Process Score for each domain and overall.',
  parts: { sci: 'Science', tech: 'Technology', soc: 'Society', cul: 'Culture', lif: 'Lifestyle' },
  stats: {
    processScore: { name: 'Average Process Score', unit: '%', better: 'higher' },
    processScience: { name: 'Science Process Score', unit: '%', better: 'higher' },
    processTechnology: { name: 'Technology Process Score', unit: '%', better: 'higher' },
    processSociety: { name: 'Society Process Score', unit: '%', better: 'higher' },
    processCulture: { name: 'Culture Process Score', unit: '%', better: 'higher' },
    processLife: { name: 'Life Process Score', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = (await fetchText(feed, {}, 1))
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
    const parsed = tables(html);
    const board = parsed[0];
    const section = html.match(/<section\b[^>]*\bid="leaderboard"[^>]*>[\s\S]*?<\/section>/gi);
    const caption = text(section?.[0] ?? '').normalize('NFKC');
    if (section?.length !== 1 || parsed.length !== 1 || !section[0].includes('<table class="leaderboard-table">')
      || !caption.includes('Performance on BrowseComp-V3') || !caption.includes('under the Pass@1 setting.')
      || !caption.includes('Average denotes the overall average.') || !caption.includes('across 300 tasks')) {
      throw new Error(benchmark + ': unexpected leaderboard scope');
    }
    if (board[0]?.map(c => c.text).join('|') !== 'Model|Success Rate (SR, %)|Process Score (PS, %)'
      || board[0][0].attrs.rowspan !== '2' || board[0].slice(1).some(c => c.attrs.colspan !== '6')
      || board[1]?.map(c => c.text).join('|') !== [...domains, ...domains].join('|')) {
      throw new Error(benchmark + ': unexpected SR or PS columns');
    }
    const reviewed: string[] = [];
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    let group = -1;
    for (const cells of board.slice(2)) {
      const name = cells[0]?.text;
      if (cells.length === 1 && cells[0].attrs.colspan === '13' && name === sections[group + 1]) {
        group++;
        continue;
      }
      if (group < 0 || !name || cells.length !== 13 || cells.some(c => c.attrs.colspan || c.attrs.rowspan)) {
        throw new Error(benchmark + ': unexpected section or row');
      }
      const values = cells.slice(1).map(c => percentage(c.text));
      if (reviewedLabels[group].includes(name)) reviewed.push(JSON.stringify([sections[group] + '|' + name, ...values]));
      if (group === 0 && name === 'Browser') continue;
      if (group === 0 || /^(?:human|browser|random|chance|oracle|average)\b/i.test(name)) {
        throw new Error(benchmark + ': unexpected reference row');
      }
      const thinking = group === 1 && name.endsWith('-Thinking');
      const model = guardSnapshot(thinking ? name.slice(0, -9) : name);
      const setup = group === 4 ? { harness: 'OmniSeeker' }
        : { setting: group === 1 ? (thinking ? 'tool-augmented, thinking' : 'tool-augmented')
          : group === 2 ? 'tool-free' : 'open-source agent' };
      const id = JSON.stringify([key(model), setup]);
      if (!key(model) || seen.has(id)) throw new Error(benchmark + ': missing or duplicate model and setup');
      seen.add(id);
      const metrics = Object.fromEntries(metricKeys.map((k, i) => [k, values[i + 1]]));
      rows.push({ model, ...setup, score: values[0], metrics });
    }
    // Permit new entries in any order. A revision to any reviewed row needs a fresh source check.
    if (createHash('sha256').update(reviewed.sort().join('\n')).digest('hex') !== expected) {
      throw new Error(benchmark + ': reviewed row missing or changed');
    }
    return rows;
  },
} satisfies Leaderboard;
