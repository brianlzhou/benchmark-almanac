// BrowserGym publishes one file per agent and benchmark. Each file can contain separate reproductions.
// Keep only named full tests. AssistantBench uses an intersection, and the WorkArena++ levels differ.
import { createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import type { BoardSource, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson, fetchText } from '../util.ts';

const space = 'https://huggingface.co/spaces/ServiceNow/browsergym-leaderboard';
export const browserGym: BoardSource = {
  name: 'BrowserGym leaderboard',
  url: space,
  feed: 'https://huggingface.co/api/spaces/ServiceNow/browsergym-leaderboard/tree/main/results?recursive=true',
  terms: 'ServiceNow publishes the BrowserGym leaderboard under MIT. ' + space + '/blob/main/README.md',
};
export const protocol = 'The BrowserGym submitter reports following the evaluation protocol.';
export const gymAliases = { 'Claude-3.5-sonnet-20241022': 'claude-3-5-sonnet-october-2024' };
const floors = { MiniWoB: 16, WebArena: 12, VisualWebArena: 4, 'WorkArena-L1': 17, WebLINX: 6 };
type Test = keyof typeof floors;

interface FileEntry { type: string; path: string; size: number; oid: string }
export interface GymRun {
  agent_name: string;
  study_id: string;
  date_time: string;
  benchmark: string;
  score: number;
  std_err: number;
  benchmark_specific: string;
  benchmark_tuned: string;
  followed_evaluation_protocol: string;
  reproducible: string;
  comments: string;
  original_or_reproduced: string;
}

// The authors identify the checkpoints for these original studies in §6.1 and Table 2.
// https://arxiv.org/html/2412.05467. Submission dates alone can select the wrong GPT-4o snapshot.
const studies: Record<Test, [string, string]> = {
  MiniWoB: ['2024-10-25_06-08-16', '2024-10-25_06-08-16'],
  WebArena: ['b5fc5be7-54cc-4fc1-a9ee-73447b9c3eae', 'd2eed215-91bb-4603-b69c-8ef8f9d57f34'],
  VisualWebArena: ['22f0611d-aeea-4ee9-a533-b45442b5e080', '7fb7eac8-4bbd-4ebe-be32-15901a7678f2'],
  'WorkArena-L1': ['2024-10-23_14-17-40', '2024-10-23_14-17-40'],
  WebLINX: ['b9451759-4f0e-492c-a3c8-fa5109d2d9b1', 'b9451759-4f0e-492c-a3c8-fa5109d2d9b1'],
};

function backend(test: Test, run: GymRun, harness: string, name: string): string {
  if (harness === 'OrbyAgent' && name === 'Claude-3.5-Sonnet') return 'Claude-3.5-sonnet-20241022';
  if (harness !== 'AgentLab GenericAgent') return name;
  const original = run.original_or_reproduced === 'Original';
  if (name === 'Claude-3.5-Sonnet') return original && run.study_id === studies[test][0]
    ? 'Claude-3.5-sonnet-20241022' : name + ' (snapshot unspecified)';
  if (name === 'GPT-4o') return original && run.study_id === studies[test][1]
    ? 'gpt-4o-2024-08-06' : name + ' (snapshot unspecified)';
  // The folder and run say o3-mini. The agent README says o1-mini, which has its own result in this study.
  if (name === 'o3-mini' && run.study_id === 'f3e1fcb8-5fc5-4115-9e00-27251508e2c7') {
    return 'o3-mini (agent README names o1-mini)';
  }
  return name === 'GPT-o1-mini' ? 'o1-mini' : name;
}

function runDate(run: GymRun): string {
  // The first studies used a 2021 sentinel. Their study identifiers start with the actual date.
  const value = run.date_time === '2021-01-01 12:00:00' ? run.study_id.slice(0, 10) : run.date_time.slice(0, 10);
  if (!/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(run.date_time) || !/^\d{4}-\d\d-\d\d$/.test(value) ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) {
    throw new Error('Invalid BrowserGym date for ' + run.agent_name);
  }
  return value;
}

// AgentLab's A3 entry is a fine-tuned model running GenericAgent. AgentTrek also names a checkpoint.
export function gymRows(test: Test, agent: string, runs: GymRun[]): LeaderboardRow[] {
  const pair = /^(GenericAgent|OrbyAgent|IpaziaHPA)-(.+)$/.exec(agent);
  if (!pair && agent !== 'A3-Qwen3.5-9B') throw new Error('Check BrowserGym agent identity: ' + agent);
  const harness = !pair || pair[1] === 'GenericAgent' ? 'AgentLab GenericAgent' : pair[1];
  const agentOrg = harness === 'OrbyAgent' ? 'Orby AI' : harness === 'IpaziaHPA' ? 'Ipazia S.p.a.' : 'ServiceNow Research';
  const link = space + '/raw/main/results/' + agent + '/' + test.toLowerCase() + '.json';
  if (!Array.isArray(runs) || !runs.length) throw new Error('Empty BrowserGym results for ' + agent);
  const seen = new Set<string>();
  const rows: LeaderboardRow[] = [];
  for (const r of runs) {
    if (r.agent_name !== agent || r.benchmark !== test || !r.study_id?.trim() || r.study_id === '-' ||
        !['Original', 'Reproduced'].includes(r.original_or_reproduced) || typeof r.comments !== 'string' ||
        [r.score, r.std_err].some(n => !Number.isFinite(n) || n < 0 || n > 100) ||
        [r.benchmark_tuned, r.benchmark_specific, r.followed_evaluation_protocol, r.reproducible]
          .some(v => v !== 'Yes' && v !== 'No')) throw new Error('Invalid BrowserGym result at ' + link);
    if (seen.has(r.study_id)) throw new Error('Duplicate BrowserGym study at ' + link);
    seen.add(r.study_id);
    const date = runDate(r);
    const note = r.comments.trim();
    if (/subset|intersection|partial benchmark|unfinished|development split/i.test(note)) {
      throw new Error('Check BrowserGym task scope at ' + link);
    }
    const declared = note.match(/\b([\d,]+) tasks\b/i);
    const expected = { MiniWoB: 625, WebArena: 812, VisualWebArena: 910, 'WorkArena-L1': 330, WebLINX: 2650 }[test];
    if (declared && Number(declared[1].replaceAll(',', '')) !== expected) throw new Error('BrowserGym task count changed at ' + link);
    const conditions = [r.original_or_reproduced];
    if (runs.length > 1) conditions.push(date + ' (' + r.study_id + ')');
    if (r.benchmark_specific === 'Yes') conditions.push('Benchmark-specific agent');
    if (r.benchmark_tuned === 'Yes') conditions.push('Benchmark-tuned');
    if (r.reproducible === 'No') conditions.push('Submitter reports no reproducibility');
    if (r.followed_evaluation_protocol === 'No') conditions.push('Modified evaluation protocol');
    if (!/^(?:NA|N\/A|Additional details|-|)$/i.test(note)) conditions.push(note);
    rows.push({
      model: backend(test, r, harness, pair?.[2] ?? agent), harness, agentOrg,
      score: r.score, date, link, setting: conditions.join(' · '),
      metrics: { stderr: r.std_err }, verified: r.followed_evaluation_protocol === 'Yes',
    });
  }
  return rows;
}

export async function readGym(test: Test): Promise<LeaderboardRow[]> {
  const tree = await fetchJson<FileEntry[]>(browserGym.feed);
  const paths = new Set<string>();
  const rows: LeaderboardRow[] = [];
  for (const file of tree) {
    if (file.type !== 'file' || !file.path.endsWith('/' + test.toLowerCase() + '.json')) continue;
    const match = /^results\/([A-Za-z0-9][A-Za-z0-9.+_-]*)\/[^/]+$/.exec(file.path);
    if (!match || paths.has(file.path)) throw new Error('Invalid or duplicate BrowserGym path ' + file.path);
    paths.add(file.path);
    await delay(1000);
    const body = await fetchText(space + '/raw/main/' + file.path);
    // A refresh can cross two revisions of main. A Git blob ID binds the body to this tree.
    const bytes = Buffer.byteLength(body);
    const oid = createHash('sha1').update('blob ' + bytes + '\0').update(body).digest('hex');
    if (file.size !== bytes || file.oid !== oid) throw new Error('BrowserGym revision changed at ' + file.path);
    rows.push(...gymRows(test, match[1], JSON.parse(body)));
  }
  if (rows.length < floors[test]) throw new Error('Incomplete BrowserGym results for ' + test);
  return rows;
}

// Two fine-tunes appear in both the authors' sheet and the Space. Require the same published score,
// keep the original submission link and preserve the study date and uncertainty. Never fold a reproduction.
export function addGym(official: LeaderboardRow[], gym: LeaderboardRow[], crossListed: string[] = []): LeaderboardRow[] {
  const out = [...official];
  const remaining = new Set(crossListed);
  for (const row of gym) {
    if (crossListed.includes(row.model) && row.harness === 'AgentLab GenericAgent' && row.setting?.startsWith('Original')) {
      const hits = official.filter(r => r.model.toLowerCase() === row.model.toLowerCase() && r.harness === row.harness);
      if (!remaining.delete(row.model) || hits.length !== 1 || hits[0].score !== row.score) {
        throw new Error('Check cross-listed BrowserGym run for ' + row.model);
      }
      const hit = hits[0];
      out[out.indexOf(hit)] = {
        ...row, ...hit, date: row.date, verified: row.verified, agentOrg: row.agentOrg, link: hit.link ?? row.link,
        setting: [hit.setting, 'BrowserGym ' + row.setting].filter(Boolean).join(' · '),
        metrics: { ...hit.metrics, ...row.metrics },
      };
    } else out.push({ ...row, source: 'browsergym' });
  }
  if (remaining.size) throw new Error('Missing cross-listed BrowserGym run for ' + [...remaining].join(', '));
  return out;
}
