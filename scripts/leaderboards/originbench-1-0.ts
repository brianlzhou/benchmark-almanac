import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { jsLiteral, tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://dataorigin.ai/benchmarks/originbench/';
const feed = 'https://dataorigin.ai/benchmarks/originbench-data.js';
const headers = ['GPT-6.1 Sol', 'Opus 5.5', 'Fable 5.1', 'Wonder 1.0', 'Spark 1.3', 'Grok 4.7', 'Gemini 4'];
// Both matrices put Gemini last. The ranking and the graded-run table put it fourth.
const names = ['GPT-6.1 Sol', 'Claude Opus 5.5', 'Claude Fable 5.1', 'Muse Wonder 1.0', 'Muse Spark 1.3', 'Grok 4.7', 'Gemini 4 Neon'];
// The public dataset card names the agents. No login, sample tasks or task files are needed.
const cardUrl = 'https://huggingface.co/datasets/DataOriginai/originbench-1.0';
const agents = ['Codex CLI','Claude Code','Claude Code','Muse CLI','Muse CLI','Codex CLI','Gemini CLI'];
const providers = ['OpenAI','Anthropic','Anthropic','Muse','Muse','xAI','Google'];
const cardHeaders = ['GPT-6.1 Sol', 'Opus 5.5', 'Fable 5.1', 'Gemini 4 Neon', 'Grok 4.7', 'Wonder 1.0', 'Spark 1.3'];
const cardNames = [names[0],names[1],names[2],names[6],names[5],names[3],names[4]];
const expertGraded = [9,8,4,1,7,8,9];
const expertReward = [60.2,87.1,93.5,0,null,null,83.8];
const uniqueSolves = [3,0,3,null,null,null,null];

function readCard(card: string) {
  const report = text(card);
  // The card lists Grok in Codex CLI, despite the summary's general vendor-agent wording.
  if (!report.includes('112 tasks · 2,748 graded runs · 20 languages.') ||
      !report.includes('Codex CLI (GPT-6.1 Sol, Grok 4.7), Claude Code (Opus 5.5, Fable 5.1), Gemini CLI (Gemini 4 Neon), Muse CLI (Wonder 1.0, Spark 1.3) — at medium effort, up to 5 runs per task.') ||
      !report.includes('GPT-6.1 Sol and Gemini 4 Neon were graded on all 9, Opus and Grok on 8, Spark on 7, Fable on only 4 and Wonder on 1.'))
    throw new Error('Review OriginBench public card and agent assignments');
  if (!report.includes('431 (55%) received the full five graded runs') ||
      !report.includes('71 pairs have no graded run at all and are counted as unsolved') ||
      !report.includes("Gemini 4 Neon's Expert mean verifier reward (83.8%)") ||
      !report.includes('above GPT-6.1 Sol (60.2%). Opus 5.5 reaches 87.1% and Fable 5.1 reaches 93.5%'))
    throw new Error('Review OriginBench card coverage and Expert rewards');
  const grids = tables(card).map(t=>t.map(r=>r.map(c=>c.text)));
  function keyed(header: string, key: number) {
    const hit = grids.filter(t=>t[0]?.join('|')===header);
    if (hit.length!==1 || hit[0].length!==8 || hit[0].some(r=>r.length!==hit[0][0].length))
      throw new Error('Review OriginBench card headings');
    const rows = new Map(hit[0].slice(1).map(r=>[r[key],r]));
    if (rows.size!==7 || !names.every(n=>rows.has(n))) throw new Error('Review OriginBench card model identities');
    return rows;
  }
  // The card ranks Gemini fourth and swaps the workflow order. Compare the two tables by name.
  function matrix(title: string, categories: string[]) {
    const hit = grids.filter(t=>t[0]?.join('|')===[title, ...cardHeaders].join('|'));
    if (hit.length !== 1 || hit[0].length !== categories.length + 1 || hit[0].some(r=>r.length!==8))
      throw new Error('Review OriginBench card matrix');
    const labels = categories.map(label=>label.replace(/ (\d+) tasks$/, ' ($1)'));
    const rows = new Map(hit[0].slice(1).map(r=>[r[0],r]));
    if (rows.size !== labels.length || !labels.every(label=>rows.has(label)))
      throw new Error('Review OriginBench card categories');
    return new Map(cardNames.map((name,j)=>[name,labels.map(label=>rows.get(label)![j+1])]));
  }
  return {
    cardTiers:matrix('Tier (n)',tier),
    cardWorkflows:matrix('Workflow (n)',workflow),
    cardRuns:keyed('Model|Runs attempted|Graded|Errored|Error rate|Tasks never graded',0),
    total:keyed('Rank|Model|Provider|pass@5|Tasks solved',1),
    difficult:keyed('Model|Expert pass@5 (9 tasks)|Hard+Expert pass@5 (35 tasks)',0),
  };
}

// The site prints a score for each chart. Read labels, never CSS widths or approximated bar heights.
function rewardDiagnostics(html:string) {
  const rewards=new Map<string, number[]>(), failed=new Map<string,number>();
  for (const [,label,delta,mean,pass] of html.matchAll(/<div class="gaprow"><span class="gl">([^<]+)<\/span>.*?<span class="gv">−(\d+\.\d) pp<small>(\d+\.\d) → (\d+\.\d)<\/small>/g)) {
    if (!names.includes(label) || rewards.has(label) || Math.abs(Number(mean)-Number(pass)-Number(delta))>0.001)
      throw new Error('Review OriginBench verifier reward gaps');
    rewards.set(label,[Number(mean),-Number(delta),Number(pass)]);
  }
  const zone=html.split("How warm each model's failures are</h3>")[1]?.split('median failed run:')[0] ?? '';
  for(const [,label,value] of zone.matchAll(/<span class="sl">([^<]+)<\/span>.*?<span class="sv">(0\.\d\d)<\/span>/g)) {
    if(!names.includes(label) || failed.has(label))throw new Error('Review OriginBench failed runs');
    failed.set(label,Number(value));
  }
  if(rewards.size!==7 || failed.size!==7 || !html.includes('median failed run: GPT-6.1 Sol 0.54 · Grok 4.7 0.00'))
    throw new Error('Review OriginBench diagnostic coverage');
  return {rewards,failed};
}
const tier = ['Trivial 4 tasks', 'Easy 42 tasks', 'Medium 31 tasks', 'Hard 26 tasks', 'Expert 9 tasks'];
const workflow = ['Release evolution 39 tasks', 'Behaviour parity 13 tasks', 'Behaviour fix 9 tasks', 'Cross-language port 10 tasks', 'Feature build 41 tasks'];
const keys = ['trivial', 'easy', 'medium', 'hard', 'expert', 'evolution', 'parity', 'fix', 'port', 'feature'];
type Result = { name: string, runs: string, solid: number, part: number, none: number, any: number, anyTasks: number };
type Summary = { tasks: number, runs: number, langs: number, models: Result[] };
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export function readOrigin(html: string, data: string, card: string): LeaderboardRow[] {
  // Both official pages have stable release data. No raw script is evaluated.
  if (sha(data) !== 'fc968abdeeca8740ff364226b33f1eab1900ad174bb296a5ac11e654217cfab3'
    || sha(html) !== 'eb6dea95c9744f0319bb23192bb6f30cd12149db3b108243ae9814a5c4615090')
    throw new Error('Review OriginBench 1.0 scoreboard and attempted-run coverage');
  const {total,difficult,cardTiers,cardWorkflows,cardRuns}=readCard(card);
  const {rewards,failed}=rewardDiagnostics(html);
  const page = text(html);
  if (!page.includes('up to five graded runs') || !page.includes('CLI agent at medium effort')) throw new Error('Unexpected OriginBench protocol');
  const d = jsLiteral<Summary>(data, data.indexOf('window.OB=') + 'window.OB='.length);
  if (d.tasks !== 112 || d.runs !== 2748 || d.langs !== 20 || d.models.length !== 7) throw new Error('Unexpected OriginBench release');
  const [tiers, workflows, coverage, former, shared] = tables(html).map(t => t.map(r => r.map(c => c.text)));
  for (const [grid, title, labels] of [[tiers, 'Tier', tier], [workflows, 'Workflow', workflow]] as const) {
    if (grid[0].join() !== [title, ...headers].join() || grid.slice(1).map(r => r[0]).join() !== labels.join()
      || grid.some(r => r.length !== 8)) throw new Error('Unexpected OriginBench matrix labels');
  }
  if (coverage[0].join('|') !== 'Model|Runs attempted|Graded|Errored|Error rate|Tasks never graded'
    || coverage.length !== 8 || coverage.some(r => r.length !== 6)) throw new Error('Unexpected run coverage');
  const runs = new Map(coverage.slice(1).map(r => [r[0], r]));
  // This panel groups tied systems in one cell. All three rows use different denominators.
  const short = ['GPT', 'Opus', 'Fable', 'Wonder', 'Spark', 'Grok', 'Gemini'];
  if (shared.length !== 5 || shared[0].join('|') !== 'Comparison|Tasks|Result' ||
      former[0].join('|') !== 'Model|Easier 62 tasks|Harder 50 tasks|Share of runs from the hard 50|Overall')
    throw new Error('Review OriginBench coverage controls');
  const retired = new Map(former.slice(1).map(r => [r[0], r[4]]));
  function comparison(i: number, title: string, tasks: number, denominator = tasks) {
    const row = shared[i];
    if (row.length !== 3 || row[0] !== title || row[1] !== String(tasks)) throw new Error('Unexpected OriginBench comparison');
    const result = new Map<string, number>();
    for (const group of row[2].split(/ (?:&middot;|·) /)) {
      const pair = /^([a-zA-Z]+(?:, [a-zA-Z]+)*) (\d+(?:\.\d)?)(%?)$/.exec(group);
      if (!pair || pair[3] !== (i === 1 ? '' : '%')) throw new Error('Unexpected OriginBench tie or unit');
      const value = Number(pair[2]);
      if (i > 1 && (value > 100 || Math.abs(Math.round(value * denominator / 100) * 100 / denominator - value) > .051))
        throw new Error('Unexpected OriginBench denominator');
      for (const name of pair[1].split(', ')) {
        const full = names[short.indexOf(name)];
        if (!full || result.has(full)) throw new Error('Unexpected OriginBench label');
        result.set(full, value);
      }
    }
    if (result.size !== names.length) throw new Error('Incomplete OriginBench comparison');
    return result;
  }
  const published = comparison(1, 'As published, pass@5 over the whole corpus', 112);
  const common = comparison(2, 'Every model got at least one graded run', 76);
  const balanced = comparison(3, 'Every model got exactly five graded runs', 60);
  const runRate = comparison(4, 'Run-level rate on those same 60 balanced tasks, 300 runs each', 60, 300);
  const seen = new Set<string>();
  if (runs.size !== names.length || coverage.slice(1).reduce((sum,r)=>sum+Number(r[2]),0)!==d.runs ||
      coverage.slice(1).reduce((sum,r)=>sum+Number(r[5]),0)!==71)
    throw new Error('Review OriginBench graded-run totals');
  return d.models.map(m => {
    const model = m.name, index = names.indexOf(model), row = runs.get(model);
    if (!row || index < 0 || seen.has(model)) throw new Error('Unreviewed OriginBench model');
    seen.add(model);
    const cardRow=total.get(model)!;
    if (cardRow[2]!==providers[index] || cardRow[0]!==String(cardNames.indexOf(model)+1)
        || cardRuns.get(model)!.join('|')!==row.join('|'))
      throw new Error('Review OriginBench provider, rank or grading counts');
    const [solved, graded] = m.runs.split(' / ').map(Number);
    if (!Number.isInteger(solved) || solved > graded || graded !== Number(row[2]) || graded + Number(row[3]) !== Number(row[1]) ||
      published.get(model) !== m.anyTasks || m.solid + m.part !== m.anyTasks || m.anyTasks + m.none !== d.tasks ||
      (100 * m.anyTasks / d.tasks).toFixed(1) !== m.any.toFixed(1)) throw new Error('Inconsistent OriginBench task and run totals');
    const metrics: Record<string, number> = {
      tasksSolved: m.anyTasks, solid: m.solid, intermittent: m.part, unsolved: m.none,
      attempted: Number(row[1]), graded, errored: Number(row[3]),
      common76: common.get(model)!, balanced60: balanced.get(model)!, balancedRunRate: runRate.get(model)!,
      errorRate: Number(row[4].replace(/%$/, '')), ungradedTasks: Number(row[5]),
    };
    const at76 = Math.round(metrics.common76 * 76 / 100), at60 = Math.round(metrics.balanced60 * 60 / 100);
    if (at76 > m.anyTasks || at60 > at76 || at76 - at60 > 16 || m.anyTasks - at76 > 36)
      throw new Error('Inconsistent OriginBench subset counts');
    // The CLI summary for Gemini says 342 / 421. The withdrawn run comparison prints 80.3%.
    // Retain the independently corroborated task counts. Do not choose a run numerator for that cell.
    const agrees = retired.get(model) === (100 * solved / graded).toFixed(1) + '%';
    if (model === 'Gemini 4 Neon') {
      if (agrees || solved !== 342 || graded !== 421 || retired.get(model) !== '80.3%')
        throw new Error('Review OriginBench Gemini run totals');
    } else if (agrees) metrics.solvedRuns = solved;
    else throw new Error('Inconsistent OriginBench run totals');
    [...tiers.slice(1), ...workflows.slice(1)].forEach((r, i) => {
      const cell = r[index + 1];
      if (!/^\d+(?:\.\d)?%$/.test(cell)) throw new Error('Unexpected OriginBench rate');
      metrics[keys[i]] = Number(cell.slice(0, -1));
    });
    const crossCheck=[...cardTiers.get(model)!, ...cardWorkflows.get(model)!];
    if (crossCheck.some((v,j)=>v!==metrics[keys[j]].toFixed(1)))
      throw new Error('Review OriginBench matrix values by model');
    const printed=cardRow;
    const [,expert,hard]=difficult.get(model)!;
    const numHard = Math.round(metrics.hard*26/100)+Math.round(metrics.expert*9/100);
    if (printed[3]!==m.any.toFixed(1)+'%' || printed[4]!==m.anyTasks+' / 112' ||
        expert!==metrics.expert.toFixed(1)+'%' || hard!==(100*numHard/35).toFixed(1)+'%')
      throw new Error('Review OriginBench card totals or Hard and Expert comparison');
    metrics.hardExpert35=Number(hard.slice(0,-1));
    metrics.expertGraded=expertGraded[index];
    const reward=expertReward[index], unique=uniqueSolves[index];
    if(reward!==null)metrics.expertReward=reward;
    if(unique!==null)metrics.uniqueSolves=unique;
    const [mean,gap,pass]=rewards.get(model)!;
    if(pass!==m.any)throw new Error('Review OriginBench verifier comparison');
    metrics.verifierMean=mean;
    metrics.rewardGap=gap;
    metrics.failedMean=failed.get(model)!;
    if(model==='GPT-6.1 Sol')metrics.failedMedian=0.54;
    if(model==='Grok 4.7')metrics.failedMedian=0;
    for (const [offset, sizes] of [[0, [4, 42, 31, 26, 9]], [5, [39, 13, 9, 10, 41]]] as const) {
      const n = sizes.reduce<number>((sum, size, j) => sum + Math.round(metrics[keys[offset + j]] * size / 100), 0);
      if (n !== m.anyTasks) throw new Error('OriginBench subtotals disagree');
    }
    return { model, score: m.any, harness: agents[index], link: cardUrl,
      setting: 'Medium effort, up to 5 graded attempts', metrics };
  });
}
const board: Leaderboard = {
  benchmark: 'originbench-1-0', url: url + '#leaderboard', feed,
  terms: 'DataOrigin publishes the leaderboard and public dataset card. Both hosts allow general reads in robots.txt. This reader uses no gated files.',
  harnesses: 'system',
  headline: 'One full reward solves a task. Attempts vary across the 112 tasks. DataOrigin names the command-line agents on the public card, including Codex CLI for Grok.',
  parts: { ...Object.fromEntries([...tier, ...workflow].map((name, i) => [keys[i],
    { name: name.replace(/ (\d+ tasks)$/, ' ($1)'), group: i < 5 ? 'Difficulty' : 'Workflow',
      ...(i < 5 ? {} : { note: 'DataOrigin inferred 71 of the 112 workflow labels from task keywords or names.' }) }])),
    hardExpert35: { name: 'Hard and Expert (35 tasks)', group: 'Difficulty', note: 'DataOrigin gives the combined score in its Expert comparison.' },
    common76: { name: 'At least one graded attempt (76 tasks)', group: 'Common coverage',
      note: 'Every system received at least one graded attempt on each of these 76 tasks.' },
    balanced60: { name: 'Five graded attempts (60 tasks)', group: 'Common coverage',
      note: 'Every system received exactly five graded attempts per task. One full reward solves the task.' },
  },
  stats: {
    expertGraded: { name: 'Expert tasks graded', unit: 'count', note: 'The Expert score counts all nine tasks, including those without a graded run.' },
    expertReward: { name: 'Mean reward on graded Expert tasks', unit: '%', note: 'The number of graded tasks varies by system. DataOrigin gives this figure for five systems.' },
    verifierMean: { name: 'Mean verifier reward', unit: 'score', note: 'DataOrigin displays the mean on a 0 to 100 scale beside the task solve rate.' },
    rewardGap: { name: 'Pass@5 minus mean reward', unit: 'score', note: 'DataOrigin prints the signed difference in percentage points.' },
    failedMean: { name: 'Mean reward on failed runs', unit: 'score', note: 'The source uses failed runs with individual rewards on a 0 to 1 scale.' },
    failedMedian: { name: 'Median reward on failed runs', unit: 'score', note: 'The source reports this on a 0 to 1 scale for two systems.' },
    uniqueSolves: { name: 'Tasks solved only by this system', unit: 'count', note: 'DataOrigin states this count for three systems. Attempt coverage differs.' },
    balancedRunRate: { name: 'Successful runs on the 60 common tasks', unit: '%',
      note: 'Each agent has 300 graded runs on this subset. DataOrigin reports this as a diagnostic.' },
    tasksSolved: { name: 'Tasks solved at least once', unit: 'count', better: 'higher' },
    solid: { name: 'Tasks solved on every graded run', unit: 'count', better: 'higher' },
    intermittent: { name: 'Tasks solved on some graded runs', unit: 'count' },
    unsolved: { name: 'Tasks never solved', unit: 'count', better: 'lower' },
    attempted: { name: 'Runs attempted', unit: 'count' },
    graded: { name: 'Graded runs', unit: 'count' },
    solvedRuns: { name: 'Successful runs', unit: 'count',
      note: 'DataOrigin gives inconsistent run figures for Gemini 4 Neon. Its task results agree across both sources.' },
    errored: { name: 'Runs with errors', unit: 'count' },
    errorRate: { name: 'Run error rate', unit: '%' },
    ungradedTasks: { name: 'Tasks without a graded run', unit: 'count' },
  },
  async fetch() { return readOrigin(await fetchText(url), await fetchText(feed), await fetchText(cardUrl)); },
};
export default board;
