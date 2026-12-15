// The authors rank complete submissions. Work often names a system even when Model repeats its name.
// Only the baseline families are reference runs. A separate source can report the very same fine-tune.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { addGym, browserGym, gymAliases, protocol, readGym } from '../lib/boards/browsergym.ts';
import { month, percent, resultLink, sheetFeed, sheetRows } from '../lib/boards/webarena-sheet.ts';

const feed = sheetFeed(0);
const reference = ['GPT', 'Qwen', 'Llama2', 'Llama3', 'CodeLLama', 'Lemur', 'Mixtral', 'Gemini Pro'];
const gpt4o = 'GPT-4o (snapshot unspecified)';
type Identity = Pick<LeaderboardRow, 'model' | 'harness' | 'models' | 'agentOrg'>;
function identity(name: string, work: string): Identity {
  if (!work) throw new Error('Missing WebArena work for ' + name);
  // https://openai.com/index/computer-using-agent/ identifies Operator as the agent powered by CUA.
  if (name === 'OpenAI Operator' && work === 'OpenAI CUA') {
    return { model: work, harness: name, agentOrg: 'OpenAI' };
  }
  if (name === 'GLM-4-32B + Qwen2.5-VL-7B' && work === 'WebChallenger') {
    return { model: 'GLM-4-32B', harness: work, models: name.split(' + ') };
  }
  // Table 7 of https://arxiv.org/html/2411.15004 distinguishes the Large run from the Small run.
  if (name === 'ScribeAgent + GPT-4o') {
    return { model: name, harness: work, models: ['ScribeAgent-Large', gpt4o] };
  }
  if (name === 'A3-Qwen3.5-9B' || name === 'AgentTrek-1.0-32B') return { model: name, harness: 'AgentLab GenericAgent' };
  // Keep the full submission name when the sheet gives no exact backend. Unlisted rows key on that name.
  if (name === 'BrowserGym + GPT-4') {
    // The sheet names GPT-4 in April 2024. A later WorkArena paper revision names GPT-4o at the same score.
    return { model: name, harness: 'BrowserGym baseline agent', agentOrg: 'ServiceNow Research' };
  }
  if (work === 'https://www.jace.ai/') return { model: name, harness: 'Jace.AI' };
  if (name === 'Claude Code + GBOX MCP') return { model: name, harness: work, agentOrg: 'GBOX AI' };
  if (name === 'GPT-4' || name === 'GPT-4o') return { model: name + ' (snapshot unspecified)', harness: work };
  return { model: name, harness: reference.includes(work) && name === work ? undefined : work };
}

export function webArenaRows(html: string): LeaderboardRow[] {
  const cells = sheetRows(html, ['a', 'Open?', 'Model Size (billion)', 'Model', 'Success Rate (%)', 'Result Source', 'Work', 'Traj', 'Note']);
  const seen = new Set<string>();
  const rows: LeaderboardRow[] = [];
  for (const r of cells) {
    const name = r.Model.text;
    const work = r.Work.text;
    const note = r.Note.text;
    if (/\bsubset\b/i.test(note) || /^human\b/i.test(name)) continue;
    const mark = r['Open?'].text;
    const size = r['Model Size (billion)'].text;
    const conditions = [];
    if (/not achievable|different observation representation|Using both API and GUI|High-level plans are derived by human|fine.?tuned|progressive summarization/i.test(note)) {
      conditions.push(note.split(' The model is available here:')[0]);
    }
    if (work === 'Agent-as-Annotators' || work === 'AgentTrek') conditions.push(work);
    // The sheet publishes months. A made-up first day can predate the model itself.
    const published = month(r.a.text);
    conditions.push('Sheet month ' + published);
    const row: LeaderboardRow = {
      ...identity(name, work), score: percent(r['Success Rate (%)'].text), setting: conditions.join(' · '),
      params: /^\d+(?:\.\d+)?$/.test(size) ? Number(size) : undefined,
      metrics: mark === '✔' || mark === '✗' ? { openSystem: Number(mark === '✔') } : undefined,
      link: resultLink(r.Traj) ?? resultLink(r['Result Source']) ?? resultLink(r.Work),
    };
    const key = JSON.stringify([row.model, row.harness, row.setting]);
    if (seen.has(key)) throw new Error('Duplicate WebArena submission ' + key);
    seen.add(key);
    rows.push(row);
  }
  if (rows.length < 48) throw new Error('Incomplete WebArena sheet');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'webarena', url: 'https://webarena.dev/og/', feed,
  terms: 'The WebArena authors publish the public submission sheet. Their source terms and attribution requirements apply.',
  aliases: gymAliases, harnesses: 'system', reference, verified: protocol,
  stats: { openSystem: { name: 'Open system', unit: 'score', note: 'The submission sheet marks an open system as 1 and a closed system as 0.' } },
  sources: { browsergym: browserGym },
  async fetch() {
    const rows = webArenaRows(await fetchText(feed));
    return addGym(rows, await readGym('WebArena'), ['A3-Qwen3.5-9B', 'AgentTrek-1.0-32b']);
  },
};
export default board;
