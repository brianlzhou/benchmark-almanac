// The project page describes the original agent inputs and backbones. Its linked sheet adds submissions.
// Require agreement on every repeated baseline. New systems keep their own harnesses and source links.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { grid } from '../lib/boards/arxiv-span-tables.ts';
import { addGym, browserGym, gymAliases, protocol, readGym } from '../lib/boards/browsergym.ts';
import { month, percent, resultLink, sheetFeed, sheetRows } from '../lib/boards/webarena-sheet.ts';

const page = 'https://jykoh.com/vwa';
const feed = sheetFeed(2044883967);
const identity = (name: string) => /^(?:GPT-4o|GPT-4|GPT-3.5|Gemini 2.5 Flash)$/i.test(name)
  ? name + ' (snapshot unspecified)' : name;

function baseRows(html: string) {
  const t = tables(html).find(t => t[0]?.some(c => c.text === 'LLM Backbone'));
  if (!t || t[0].slice(0, 4).map(c => c.text).join('|') !== 'Model Type|LLM Backbone|Visual Backbone|Inputs') {
    throw new Error('VisualWebArena backbone columns changed');
  }
  const out = new Map<string, LeaderboardRow>();
  // The header spans two rows even though the second header row is absent.
  for (const [kind, llm, vision, inputs, value] of grid(t.slice(1))) {
    if (kind === 'Human Performance') continue;
    if (!kind || !llm || !vision || !inputs) throw new Error('Invalid VisualWebArena backbone row');
    const extra = vision !== '-' && llm !== vision;
    const model = identity(llm);
    const key = [kind, llm + (extra ? ' + ' + vision : '')].join('|').toLowerCase();
    if (out.has(key)) throw new Error('Duplicate VisualWebArena baseline ' + key);
    out.set(key, {
      model: extra && model !== llm ? model + ' + ' + vision : model, score: percent(value), setting: kind + '; ' + inputs,
      harness: extra ? 'Visual backbone: ' + vision : undefined,
      models: extra ? [model, vision] : undefined,
    });
  }
  if (out.size < 23) throw new Error('Incomplete VisualWebArena project table');
  return out;
}

function submission(name: string, work: string): Pick<LeaderboardRow, 'model' | 'harness' | 'models'> {
  // The VisualWebArena footnote names a different vision model from WebArena.
  // https://jayoohwang1.github.io/webchallenger-site/
  if (name === 'GLM-4-32B' && work === 'WebChallenger') {
    return { model: name, harness: work, models: [name, 'Qwen3-VL-4B-Instruct'] };
  }
  if (name === 'A3-Qwen3.5-9B' && work === 'Agent-as-Annotators') return { model: name, harness: 'AgentLab GenericAgent' };
  if (name === 'Llama-3-70B + Search' && work === 'Tree Search for LM Agents') {
    return { model: 'LLaMA-3-70B-Instruct', harness: work };
  }
  // ICAL publishes its own baseline and its augmented run. Only the latter uses ICAL.
  if (name === 'Qwen2-VL' && work === 'ICAL') return { model: name };
  if (name === 'Qwen-VL-7B' && work === 'ViGoRL') return { model: name };
  const pieces = name.split(' + ');
  if (pieces.length > 1 && !['R-MCTS', 'Search', 'WebDreamer', 'ICAL'].includes(pieces[1])) {
    throw new Error('Check VisualWebArena submission ' + name);
  }
  // The unlisted leaderboard groups by name alone. Preserve submitted agent names on ambiguous backends.
  const model = identity(pieces[0]);
  if (model !== pieces[0]) return { model: work + ' + ' + model, harness: work };
  return { model: pieces.length > 1 ? name : model, harness: work };
}

export function visualRows(html: string, sheet: string) {
  const base = baseRows(html);
  const rows = [...base.values()];
  const cells = sheetRows(sheet, ['Release Date', 'Model Type', 'Model', 'Inputs', 'Success Rate (%)', 'Result Source']);
  const seen = new Set<string>();
  for (const r of cells) {
    const kind = r['Model Type'].text;
    const name = r.Model.text;
    const work = r['Result Source'].text;
    const score = percent(r['Success Rate (%)'].text);
    if (work === 'VisualWebArena') {
      const key = [kind, name].join('|').toLowerCase();
      if (score !== base.get(key)?.score || !base.delete(key)) throw new Error('Check VisualWebArena baseline ' + key);
      continue;
    }
    const key = [kind, name, work, r.Inputs.text, r['Release Date'].text].join('|');
    if (seen.has(key) || !kind || !r.Inputs.text) throw new Error('Invalid VisualWebArena submission ' + key);
    seen.add(key);
    rows.push({
      ...submission(name, work), score, link: resultLink(r['Result Source']),
      setting: [kind, r.Inputs.text, name, work, 'Released ' + month(r['Release Date'].text)].join(' · '),
    });
  }
  if (base.size || seen.size < 15) throw new Error('Incomplete VisualWebArena submission sheet');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'visualwebarena', url: page, feed, harnesses: 'system', verified: protocol,
  terms: 'The authors publish the project results and linked submission sheet. Their source terms and attribution requirements apply.',
  aliases: { ...gymAliases, 'LLaMA-3-70B-Instruct': 'llama-3-70b' },
  sources: { browsergym: browserGym },
  async fetch() {
    const rows = visualRows(await fetchText(page), await fetchText(feed));
    return addGym(rows, await readGym('VisualWebArena'), ['A3-Qwen3.5-9B']);
  },
};
export default board;
