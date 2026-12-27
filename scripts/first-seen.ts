// The day we first saw each leaderboard score: data/scores/first-seen.json. The sync dates a score at its model's
// release, so a model a board tested months later looks as if it had that score all along. This ledger keeps the
// day a score first showed up on a board we already read, so the time machine (src/lib/as-of.ts) can place it there.
//
// A row is one board entry: benchmark, model id (or "~" and the board's own name for an unlisted entry), setting
// and harness. Only new posts count. These rows are not new posts and stay out of the ledger, so they keep their
// release date:
//   - every row we had on `since`, the first day the scores file was in git
//   - the rows of a board on the day we first read it: they came with the importer, not with a new post
//   - the rows of a model on the day it joined data/models.json: the board may have listed it long before
//   - a board whose entries mostly changed keys at once (a renamed harness, a parser change): the board's
//     rows didn't change, our reading of them did
// When an unlisted entry resolves to a catalog model, carry its first day over to the new key if we know it.
// A listed row keeps its first day if it leaves a board and comes back. A row we had on `since` that leaves and
// comes back counts as new on its return.
//
// Run it after the leaderboard sync, before the commit. It compares the working copy of the leaderboard store
// (scripts/lib/scores.ts) with the last committed one (git HEAD), and stamps today on the rows that are new. With no git history it only
// makes sure the file exists.
//
// usage: node scripts/first-seen.ts [--backfill] [--dry]
//   --backfill rebuilds the ledger from the git history of the scores file, then adds the working copy's new rows
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';
import { ROOT, dataPath, readJson, today } from './lib/util.ts';
import { exactModelResolver, rematchedParticipants, type CatalogModel } from './lib/models.ts';
import { ROWS_DIR, STORE_FILE, readScores, readScoresAt } from './lib/scores.ts';

type BoardRow = [string, string, string | null, string | null, ...unknown[]];
interface Source { url?: string; feed?: string; published?: string }
type BoardAliases = Record<string, Record<string, string>>;
interface Info { open?: boolean; source?: string; link?: string; submitter?: string; agentOrg?: string; models?: string[]; run?: string; reportedRelease?: string }
interface Scores {
  boards: Record<string, Source & { sources?: Record<string, Source> }>;
  rows: BoardRow[];
  others?: BoardRow[];
}
export interface Ledger {
  about: string;
  /** The first day the scores file was in git. Rows we had then may be older: they keep their release date. */
  since: string;
  updated: string;
  /** The day we first read each board that came after `since`. */
  boards: Record<string, string>;
  columns: string[];
  /** benchmark, entry (model id, or "~" and the board's name), setting, harness, first day seen */
  rows: [string, string, string | null, string | null, string][];
}

const OUT = dataPath('scores', 'first-seen.json');
const ABOUT =
  'The day we first saw each leaderboard score that a board posted after we started reading it. Written by scripts/first-seen.ts after each sync. Rows we had on the `since` day, rows that came with a board on the day we first read it, and rows of a model on the day it joined the catalog are not listed: they keep their model release date.';
/** A board whose new keys outnumber half its rows (and at least this many) changed how we read it, not what it says. */
const MASS = 5;

export const rowKey = (benchmark: string, entry: string, setting: string | null | undefined, harness: string | null | undefined) =>
  `${benchmark}\t${entry}\t${setting ?? ''}\t${harness ?? ''}`;

const git = (...args: string[]) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 30 });

/** Every row's key and each board's row count in one version of the scores file. */
function keysOf(s: Scores) {
  const entries = new Map<string, Info | null>();
  const blends = new Map<string, BoardRow>();
  const annotated = new Map<string, BoardRow>();
  const researchRows: BoardRow[] = [];
  const webDevRows: BoardRow[] = [];
  const arenaRows: BoardRow[] = [];
  const speechRows: BoardRow[] = [];
  const helmetRows: BoardRow[] = [];
  const persianRows: BoardRow[] = [];
  const robotRows: BoardRow[] = [];
  const portugueseRows: BoardRow[] = [];
  const meraRows: BoardRow[] = [];
  const medBenchRows = new Map<string, BoardRow>();
  const xtdRows = new Map<string, BoardRow>();
  const perBoard = new Map<string, number>();
  // A historical table has its own publication date. Keep it out of the live
  // post count, including when --backfill replays the import from git.
  function collect(r: BoardRow, entry: string) {
    const info = (r[9] as Info | undefined) ?? {};
    if (info.source && s.boards[r[0]]?.sources?.[info.source]?.published) return;
    const k = rowKey(r[0], entry, r[2], r[3]);
    // Duplicate keys have no unique predecessor. An unlisted date may be the model release if the publisher says so.
    const facts = entry.startsWith('~') && !info.reportedRelease ? { ...info, run: r[5] as string | undefined } : info;
    if (r[0] === 'anpi-v3' || r[0] === 'robomme' || r[0] === 'dutch-model-benchmark' || correctedBoards.has(r[0])) annotated.set(k, r);
    if (entry === mistralBase || entry === mistralInstruct || restoredMistralKeys.has(k)) annotated.set(k, r);
    if (k === meraKey) meraRows.push(r);
    if (k === portugueseKey) portugueseRows.push(r);
    if (k === researchKey) researchRows.push(r);
    if (r[0] === 'webdev-arena') webDevRows.push(r);
    if (arenaBoards.has(r[0]) && entry === r[1]) arenaRows.push(r);
    if (r[0] === 'helmet' && entry === r[1]) helmetRows.push(r);
    if (r[0] === 'persian-ifeval' && r[2] === 'Thinking' && r[3] === null) persianRows.push(r);
    if (r[0] === 'hf-speech-bench') speechRows.push(r);
    if (r[0] === 'robomme' && entry.startsWith('~')) robotRows.push(r);
    if (r[0] === 'medbench-opencompass' || r[0] === 'medbench-opencompass-v5-llm') medBenchRows.set(k, r);
    if (r[0] === xtd) xtdRows.set(k, r);
    if (info.models) blends.set(k, r);
    entries.set(k, entries.has(k) ? null : facts);
  }
  for (const r of s.rows) collect(r, r[1]);
  for (const r of s.others ?? []) collect(r, `~${r[1]}`);
  for (const k of entries.keys()) {
    const b = k.slice(0, k.indexOf('\t'));
    perBoard.set(b, (perBoard.get(b) ?? 0) + 1);
  }
  return { entries, blends, annotated, researchRows, webDevRows, arenaRows, speechRows, helmetRows, persianRows, robotRows, portugueseRows, meraRows, xtdRows, medBenchRows, perBoard, boards: s.boards };
}

export function snapshot(scores: Scores, models: CatalogModel[], aliases: BoardAliases = {}) {
  const catalog = new Set(models.map(m => m.id));
  const exact = exactModelResolver(models);
  function resolve(board: string, name: string) {
    const id = aliases[board]?.[name];
    return id && catalog.has(id) ? { id } : exact(name);
  }
  const released = new Map(models.map(m => [m.id, m.released]));
  return { ...keysOf(scores), catalog, resolve, released };
}
type Snapshot = ReturnType<typeof snapshot>;

function sameSource(a?: Source, b?: Source) {
  return a?.url && a.feed && a.url === b?.url && a.feed === b.feed;
}

// ANPI adds the current number of completed documents to the setting. The
// provider, effort and template flags are still part of the actual setting.
const anpi = 'https://anpaure.github.io/pretraining-index/v3.html';
const anpiCurrent = 'https://pretraining-index.github.io/v3.html';
const robo = 'https://robomme.github.io/leaderboard.html';

function progress(r: BoardRow) {
  const m = r[8] as Record<string, number> | undefined;
  if (!m || !r[2]) return;
  const { documents: n, hardDocuments: h, blanks } = m;
  if (![n, h, blanks].every(Number.isSafeInteger) || n < 1 || n > 582 || h < 1 || h > 82 ||
      n < h || n - h > 500 || blanks < 1 || blanks > 5514) return;
  const terms = r[2].split(' · ');
  if (terms.some(t => !t) || terms[0].includes('cloze documents')) return;
  if (n !== 582 && terms.splice(1, 1)[0] !== n + '/582 cloze documents') return;
  const flags = terms.slice(1);
  if (!['', 'floor estimate', 'without chat template', 'floor estimate · without chat template'].includes(flags.join(' · '))) return;
  return { n, h, blanks, setting: terms.join(' · ') };
}

// These exact source labels lost an author credit on RoboMME. Parentheses
// elsewhere can denote a different version, setting or participant.
const credits = new Map([
  ['Code-as-Memory', 'Ryu et al.'], ['Astra-Guide', 'Chen et al.'], ['MEMI-Astra-Act', 'Ryu et al.'],
  ['Embodied-Astra', 'Jedlicki et al.'], ['ZoeInside-MemVLA', 'Sun et al.'], ['GR-SAC', 'Zoellent'],
  ['LTM-π', 'Sun et al.'], ['3-tier Astra', 'Chen et al.'], ['PonderPounce-WM', 'Jung et al.'],
  ['PonderPounce', 'Choi et al.'], ['T²Mem', 'Liu et al.'], ['MemER', 'Sridhar et al.'],
  ['SAM2Act', 'Fang et al.'], ['DP-Unet', 'Chi et al.'],
]);

// Reviewed corrections to existing rows. A different feed, metric, setting or
// participant is a new observation. Never infer a rename from equal scores alone.
type Identity = [entry: string, setting: string | null, harness: string | null];
const corrections: [board: string, feed: string, before: Identity, after: Identity, score?: number][] = [];
// WebWatcher names model families in Table 1. Removing guessed snapshot
// links leaves the same results, including each separate retrieval run.
for (const [model, label, harness] of [
  ['gemini-2-5-flash-sep-2025', 'Gemini-2.5-flash', 'Direct Inference'],
  ['gemini-2-5-flash-sep-2025', 'Gemini-2.5-flash', 'RAG Workflow'],
  ['gpt-4o-mar-2025', 'GPT-4o', 'Direct Inference'],
  ['gpt-4o-mar-2025', 'GPT-4o', 'RAG Workflow'],
  ['gemini-2-5-pro-jun-2025', 'Gemini-2.5-Pro', 'Reasoning Model'],
] as const) corrections.push(['hle-vl', 'https://arxiv.org/html/2508.05748',
  [model, null, harness], ['~' + label, null, harness]]);
// GLEE contestant names do not establish a model identity.
for (const [model, agent] of [
  ['claude-2', '2'],
  ['mistral-nemo', 'nemo'],
  ['qwen3-30b-a3b-instruct-jul-2025', 'qwen3-30b-a3b-instruct-2507'],
  ['qwen3-30b-a3b-thinking-jul-2025', 'qwen3-30b-a3b-thinking-2507'],
  ['olmo-3-32b-think', 'olmo3-32b-think'],
  ['claude-opus-5', 'opus 5'],
  ['grok-4-6', 'grok 4.6'],
  ['claude-opus-5-5', 'opus 5(5)'],
] as const) corrections.push(['glee', 'https://glee-competition.com/leaderboard-snapshot/overall-all.json',
  [model, null, agent], ['~' + agent, null, agent]]);
// The local sync and main occur in both orders in git history. Only the same
// measurements can return to their previous names during a backfill.
corrections.push(['glee', 'https://glee-competition.com/leaderboard-snapshot/overall-all.json',
  ['~2', null, '2'], ['claude-2', null, '2'], 1781.1]);
const foodTruckFeed = 'https://foodtruckbench.com/';
const gemmaOriginal: Identity = ['gemma-4-26b-a4b', 'median run; 30 days', null];
const gemmaWarning: Identity = ['~Gemma 4 26B A4B ⚠️', 'median run; 30 days', null];
const gemmaMarked: Identity = ['gemma-4-26b-a4b', 'median run; 30 days; source warning ⚠️', null];
corrections.push(['foodtruck-bench', foodTruckFeed, gemmaOriginal, gemmaWarning]);
corrections.push(['foodtruck-bench', foodTruckFeed, gemmaWarning, gemmaOriginal, 4386]);
corrections.push(['foodtruck-bench', foodTruckFeed, gemmaWarning, gemmaMarked, 4386]);
corrections.push(['foodtruck-bench', foodTruckFeed, gemmaOriginal, gemmaMarked, 4386]);

// WildlifeBench kept seven OpenRouter measurements and published 14 main Kaggle results.
const wildlife = 'wildlifebench-wildlife-knowledge';
const wildlifeFeed = 'https://wildlifebench.org/data/wildlife-knowledge/results.json';
const wildlifeSetting = 'Zero-shot, single pass';
const wildlifeOriginals = [
  ['muse-spark-1-3', 'max', 84.74],
  ['gpt-6-1-sol', 'max', 83.46],
  ['gemini-4-argon', 'high', 80.47],
  ['grok-4-7', 'xhigh', 72.87],
  ['qwen3-8-2-4t-a95b', 'xhigh', 63.5],
  ['mistral-large-4', 'high', 60.75],
  ['claude-haiku-5-5', 'max', 57.4],
] as const;
const wildlifeAdditions = [
  ['gemini-4-neon', 'high', 85.67],
  ['gpt-6-3-astra', 'high', 85.0],
  ['gemini-3-8-flash', 'high', 82.87],
  ['claude-opus-5-5', 'high', 81.88],
  ['gpt-6-2-sol', 'high', 80.87],
  ['gemini-4-hydrogen', 'high', 79.3],
  ['claude-sonnet-5-5', 'high', 72.26],
  ['~Gemini 3.1 Flash-Lite Preview *', 'high', 69.94],
  ['gemini-3-5-flash-lite', 'high', 69.83],
  ['gpt-6-luna', 'high', 68.6],
  ['gpt-5-4-nano', 'high', 40.54],
  ['gpt-oss-120b', 'high', 40.5],
  ['gemma-4-31b-it', 'own', 36.57],
  ['gemma-4-26b-a4b', 'own', 32.59],
] as const;
for (const [model, effort, score] of wildlifeAdditions) corrections.push([wildlife, wildlifeFeed,
  [model, wildlifeSetting, null], [model, wildlifeSetting + '; Kaggle; reasoning ' + effort, null], model.startsWith('~') ? undefined : score]);
for (const [model, effort, score] of wildlifeOriginals) corrections.push([wildlife, wildlifeFeed,
  [model, wildlifeSetting, null], [model, wildlifeSetting + '; OpenRouter; reasoning ' + effort, null], score]);
// MedBench reports an August 2024 release for this August 2025 evaluation.
corrections.push(['medbench-opencompass-3',
  'https://medbench.opencompass.org.cn/api/v1/base/evaluation/list/v3 (periodId=3, evaluationType=1,3)',
  ['grok-2-dec-2024', null, null], ['grok-2-aug-2024', null, null], 78.5]);
// The March 11 result changed only the capitalization of its model label.
const unhingedPage = 'https://huggingface.co/spaces/overhead520/Unhinged-ERP-Benchmark';
corrections.push(['unhinged-erp-benchmark', unhingedPage + '/raw/main/index.html',
  ['~Qwen-3.5-27b-derestricted', 'non-thinking, IQ4_XS', null],
  ['~Qwen-3.5-27b-Derestricted', 'non-thinking, IQ4_XS', null]]);
// micro1 marks early access with an asterisk. Decision Bench includes the Modal host in its label.
corrections.push(['realworkdecision-micro1', 'https://www.micro1.ai/benchmarks/real-work-decision',
  ['~Gemini Helium*', null, null], ['gemini-helium', 'early access', null], 61.1]);
corrections.push(['decision-bench-atlan', 'https://decisionbench.ai/viewer.json',
  ['~Clef 2 (open weights on Modal)', 'laya, local harness changes, scored 1071/1071', 'Decision Bench 0.3.0'],
  ['clef-2', 'open weights on Modal, laya, local harness changes, scored 1071/1071', 'Decision Bench 0.3.0'], 92.34360410831]);
// The archived contests explicitly name the Chat models. Keep each opponent and vote count.
for (const [size, opponent, votes] of [[70, 'GPT-3.5', 22679], [13, 'Mistral 7B', 14029]] as const) {
  const setting = 'Llama 2 ' + size + 'B vs ' + opponent + '; archive 2023-12-25';
  corrections.push(['llmboxing', 'https://web.archive.org/web/20231225081704/https://llmboxing.com/leaderboard',
    ['llama-2-' + size + 'b', setting, null], ['llama-2-chat-' + size + 'b', setting, null], votes]);
}
for (const size of [3, 7, 32, 72]) {
  for (const harness of [null, 'Ego3D-VLM']) {
    corrections.push(['ego3d-bench', 'https://arxiv.org/html/2509.06266',
      [`qwen2-5-${size}b`, null, harness], [`qwen2-5-vl-${size}b`, null, harness]]);
  }
}
for (const [model, product] of [['gpt-5-1-pro', 'ChatGPT'], ['claude-sonnet-4-5', 'Claude.ai'], ['claude-opus-4-5', 'Claude.ai']]) {
  corrections.push(['finch-finworkbench', 'https://huggingface.co/datasets/FinWorkBench/Finch/resolve/main/figs/exp_results.jpg (transcribed 2026-11-08)',
    [model, null, 'Product'], [model, null, product]]);
}
for (const [entry, product] of [['claude-3-opus', 'Claude.ai'], ['gpt-4o-may-2024', 'ChatGPT'], ['~Gemini Advanced', 'Gemini App']]) {
  corrections.push(['mossbench', 'https://raw.githubusercontent.com/xirui-li/MOSSBench/HEAD/README.md',
    [entry, 'Web version', null], [entry, 'Web version', product]]);
}
corrections.push(['proof-news-election-myths', 'https://raw.githubusercontent.com/ProofNews/aidp/main/data/Chatbots_Election_Misinfo.csv',
  ['gpt-4-jun-2023', null, null], ['~ChatGPT Web', 'Free service (source label GPT 4)', null]]);
// ANPI's runners identify the Preview endpoint under the Base display name.
corrections.push(['anpi-v1', 'https://raw.githubusercontent.com/anpaure/pretraining-index/main/runs/anpaure_v1_calibrated.json',
  ['~Ripple 65B Base', 'base, zero reasoning tokens reported', null],
  ['ripple-65b-preview', 'post-trained (source label Ripple 65B Base), zero reasoning tokens reported', null]]);
const rippleSetting = 'openrouter, 499/500 cloze documents, reasoning tokens on 1 response';
corrections.push(['anpi-v2', 'https://anpaure.github.io/pretraining-index/v2.html',
  ['~Ripple 65B Base', rippleSetting, null], ['ripple-65b-preview', rippleSetting, null]]);
// The release and hosting choice now live in separate columns on these three Epoch boards.
for (const [id, name, version] of [
  ['chess-puzzles', 'Chess Puzzles', '2.1.0'],
  ['mystery-game-puzzles', 'Mystery Game Puzzles', '1.2.1'],
  ['otis-mock-aime-2024-2025', 'OTIS Mock AIME 2024-2025', '1.1.6'],
]) {
  corrections.push([id, `https://epoch.ai/data/benchmarks.csv (${name})`,
    ['~gemma-4-31B-it-self-hosted', `task version ${version}`, 'Epoch'],
    ['gemma-4-31b-it', `self-hosted, task version ${version}`, 'Epoch']]);
}
for (const [entry, setting, harness] of [
  ['openai-cua', 'Human-in-the-loop', 'OpenAI Operator'],
  ['~Skyvern 2.0', 'Autonomous', 'Skyvern'],
  ['~Skyvern 2.0 on Browserbase', 'Autonomous', 'Skyvern'],
]) {
  corrections.push(['webbench-halluminate', 'https://webbench.ai/assets/index-BZfRa_LN.js',
    [entry, setting, null], [entry, setting, harness]]);
}
// The same JEV observations now identify the NVFP4 precision from the source model URL.
// The BF16 checkpoint has no predecessor. Both boards must retain their own score field.
for (const [id, field] of [['decision-index', 'balanced_skill'], ['decision-index-v0-3', 'public_skill']]) {
  corrections.push([id,
    'https://huggingface.co/spaces/multimodalart/jev-decision-index/resolve/main/data/index.json (scores.' + field + ')',
    ['~Nemotron-3.5-Decision-8B', null, null], ['nemotron-3-5-decision-8b', 'NVFP4', null]]);
}
// The publisher clarified that the original checkpoint used twice the training data.
corrections.push(['robomme-plus', 'https://robomme.github.io/data/plus.json',
  ['~SimpleMemVLA', 'ZS', null], ['~SimpleMemVLA (2×)', 'ZS', null]]);
// The same RPent submission now includes its team name.
corrections.push(['robodojo', 'https://robodojo-benchmark.com/data/leaderboard.generated.json (sim, average score)',
  ['~HarnessVLA', null, null], ['~RPent-HarnessVLA', null, null]]);
const flash = 'deepseek-v4-1-flash', october = 'deepseek-v4-1-flash-1017';
// FrontierVideo Figure 1 identifies the preview run, not the later official edition.
const video = 'https://frontiervideo.github.io/';
corrections.push(['frontiervideo', video, [flash, null, 'Claude Code'], [october, null, 'Claude Code'], 29.8]);
// Miðeind already linked the October checkpoint. Its two settings are separate runs.
const icelandicBoards = [
  'icelandic-llm-leaderboard-v2', 'icelandic-wikiqa',
  ...['case-government', 'gec', 'generative-quality', 'idioms', 'popular-culture', 'terminology'].map(part => 'mideind-icelandic-' + part),
];
for (const id of icelandicBoards) {
  for (const effort of ['off', 'on']) {
    corrections.push([id, 'https://huggingface.co/spaces/mideind/icelandic-llm-leaderboard/raw/main/leaderboard.json',
      [flash, effort, null], [october, effort, null]]);
  }
}
// OpenRSI identified its November 16 Codex CLI run as the October checkpoint.
const physics = 'https://openrsi.foundation/openrsi-physics/';
corrections.push(['openphysics-bench', physics + 'data/site.json',
  [flash, 'max', 'Codex CLI'], [october, 'max', 'Codex CLI'], 20.73]);
// These publishers added the checkpoint to two existing Flash labels.
corrections.push(['autorlbench', 'https://raw.githubusercontent.com/Thinking-Space/AutoRLBench/main/page/trace-data.js',
  [flash, null, 'DeepSeek Harness'], [october, null, 'DeepSeek Harness'], 25]);
const raycaster = 'https://eval.raycaster.ai/benchmarks/biopharma-bench/';
const raycasterSetting = 'V0.2; high 81 / 81 tasks; 81 tasks';
corrections.push(['biopharma-bench', raycaster, [flash, raycasterSetting, 'Pi'], [october, raycasterSetting, 'Pi'], 48.1]);
corrections.push(['deepfinance', 'https://www.juliusresearch.ai/blog/deep-finance (chart aria-labels: mean rubric score, cost per task, tokens per task)',
  [flash, 'max', 'OpenCode 1.19.3'], [october, 'max', 'OpenCode 1.19.3']]);
// Agent Arena's December 15 release names the October Flash and August Pro
// checkpoints. The reader put Pro's checkpoint date in the publication field.
const agentFeed = 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset (subset ';
const agentRelease = '2026-12-15';
const agentCorrections = [
  ['agent-arena', 'agent, split latest, category overall)', -0.4382, -2.7969],
  ['agent-arena-index', 'agent_capability, split latest, every category)', 1095.39, 1071.8],
] as const;
for (const [id, subset, max, high] of agentCorrections) {
  corrections.push([id, agentFeed + subset, [flash, 'max', null], [october, 'max', null], max]);
  corrections.push([id, agentFeed + subset, ['deepseek-v4-pro', 'high', null], ['deepseek-v4-pro-0813', 'high', null], high]);
}
// These SuperCLUE tables predate some of the releases chosen by a bare model name.
// Scope each correction to the published round, total and original setting.
const workbook = (folder: string, month: string) =>
  'https://www.superclueai.com/data/' + folder + '/' + encodeURIComponent(month) + '.xlsx';
const fact = workbook('specialized_list/Fact', '2025年4月');
const hard = 'https://www.cluebenchmarks.com/superclue_2024 (SuperCLUE-Hard成绩 table in the PDF)';
const deepSearch = workbook('agent_list/DeepSearch', '2025年11月');
const webCoding = workbook('specialized_list/WebCoding', '2025年12月');
corrections.push(
  ['superclue-fact', fact, ['deepseek-r1-may-2025', null, null], ['deepseek-r1', null, null], 86.02],
  ['superclue-fact', fact, ['gemini-2-5-pro-jun-2025', null, null], ['gemini-2-5-pro-mar-2025', null, null], 84.95],
  ['superclue-fact', fact, ['~Claude 3.7 Sonnet(Extended)', null, null], ['claude-3-7-sonnet', 'Extended', null], 84.23],
  ['superclue-hard', hard, ['gemini-2-0-flash-feb-2025', null, null], ['gemini-2-0-flash-dec-2024', null, null], 55.5],
  ['superclue-hard', hard, ['deepseek-v3-mar-2025', null, null], ['deepseek-v3', null, null], 54.8],
  ['superclue-hard', hard, ['~Claude 3.5 Sonnet(20241022)', null, null], ['claude-3-5-sonnet-october-2024', null, null], 54.6],
  ['superclue-v', workbook('multimodal_list/V', '2024年10月'),
    ['~GPT-4-Turbo-0409', 'API', null], ['gpt-4-turbo-apr-2024', 'API', null], 65.93],
  ['superclue-cpif', workbook('specialized_list/CPIF', '2025年11月'),
    ['hunyuan-t1', null, null], ['hunyuan-t1', '20250822', null], 66.15],
  ['superclue-deepsearch', deepSearch, ['qwen3-max', '模型 / 网页', null], ['qwen3-max', 'Thinking Preview / 模型 / 网页', null], 59.05],
  ['superclue-deepsearch', deepSearch, ['deepseek-v3-2-exp', '模型 / 网页 / 深度搜索+联网', null],
    ['deepseek-v3-2-exp', 'thinking / 模型 / 网页 / 深度搜索+联网', null], 37.14],
  ['superclue-faith', workbook('specialized_list/Faith', '2025年12月'),
    ['deepseek-v3-2', 'API', null], ['deepseek-v3-2', 'thinking / API', null], 79.51],
  ['superclue-mkt', workbook('specialized_list/Mkt', '2026年1月'),
    ['deepseek-v3-2', 'API', null], ['deepseek-v3-2', 'thinking / API', null], 85.74],
  ['superclue-vlr', workbook('multimodal_list/VLR', '2025年5月'),
    ['claude-3-7-sonnet', 'API', null], ['claude-3-7-sonnet', 'reasoning / API', null], 52.19],
  ['superclue-webcoding', webCoding, ['claude-opus-4-5', 'API', null], ['claude-opus-4-5', 'reasoning / API', null], 69.8],
  ['superclue-webcoding', webCoding, ['deepseek-v3-2', 'API', null], ['deepseek-v3-2', 'thinking / API', null], 64.37],
  ['superclue-webcoding', webCoding, ['gpt-5-2', 'API', null], ['gpt-5-2', 'high / API', null], 65.25],
);
// Ai2 moved the VLM from the policy name into its own field. Only the verified
// labels with unchanged measurements, test dates and submitter data can carry a date.
const molmoFeed = 'https://molmospaces.allen.ai/benchmark/data/index.json';
const molmoPage = 'https://molmospaces.allen.ai/leaderboard/ms';
const inDomain = 'Using MolmoSpaces data';
for (const [name, vlm, label, trained] of [
  ['Veriskill', 'Gemini-ER', 'Veriskill (Gemini)', true],
  ['Veriskill', 'Qwen3.8-27B', 'Veriskill (Qwen)', true],
  ['PAT', 'Qwen3.8-27B', 'PAT', true],
  ['EchoPolicy-0', 'Gemini-3.8-Flash'], ['MagicBrain', 'Qwen3.7-Plus'],
  ['Cosmic', 'Gemini-ER'], ['Phoenix', 'Gemini-ER'], ['silos-0', 'GPT-6.1-Sol'],
  ['PAT-RoboLab', 'Qwen3.8-27B'], ['TiPToP', 'Gemini-ER'],
] as const) {
  corrections.push(['molmospaces', molmoFeed, ['~' + name + ' + ' + vlm, null, null],
    ['~' + (label ?? name), 'VLM ' + vlm + (trained ? ' · ' + inDomain : ''), null]]);
}
for (const policy of ['MolmoBot-Img', 'MolmoBot', 'MolmoBot-f3', 'MolmoBot-pi0', 'pi0.5-MolmoSpaces']) {
  corrections.push(['molmospaces', molmoFeed, ['~' + policy, null, null], ['~' + policy, inDomain, null]]);
}

const research = 'superclue-deepresearch';
const researchName = 'Deep Research(Pro)';
const researchKey = rowKey(research, '~' + researchName, '网页', null);
const maze = 'maze-bench', legacyMaze = 'maze-bench-1-0', zero = 'zerobench';
const agri = 'agrieval-harbin';
const plotly = 'dataanalyticsbench-plotly';
const beyondArena = 'beyondarena-tabular';
const firmMem = 'firmmem-bench';
const phailDroid = 'phail-droid-everyday';
// Conceptual Reasoning publishes model release days, not execution days. Match
// only the reviewed corrections from the same CSV and preserve the first post.
const criURL = 'https://conceptualreasoning.ai/';
const criFeed = criURL + 'data/cri-scores.csv';
const criSources = [
  ['lmca', 'lmca', '', 15.24, 5.48],
  ['dtbench', 'dtbench', ' (100 * dtbench_accuracy)', 62.67, 51.73],
  ['accord-conceptual-consistency', '', ' (concord)', 41.64, 14.58],
  ['conceptual-reasoning-index', '', ' (0.6 LMCA + 0.2 ACCoRD + 0.2 DTBench, as the page computes)', 25.03, 10.11],
] as const;
const lmcaEditions: [from: string, to: string, score: number, reported: string][] = [
  ['gpt-3-5-turbo-jan-2024', 'gpt-3-5-turbo-nov-2023', 9.65, '2023-11-06'],
  ['gemini-2-5-flash-lite-sep-2025', 'gemini-2-5-flash-lite-jun-2025', 18.07, '2025-06-17'],
  ['~GPT-4 (snapshot unspecified)', 'gpt-4-jun-2023', 17.06, '2023-06-13'],
  ['~GPT-4 Turbo (snapshot unspecified)', 'gpt-4-turbo-apr-2024', 9.78, '2024-04-09'],
  ['~GPT-4o (snapshot unspecified)', 'gpt-4o-may-2024', 16.59, '2024-05-13'],
  ['~GPT-4o mini (snapshot unspecified)', 'gpt-4o-mini', 10.37, '2024-07-18'],
  ['~Gemini 2.5 Flash (snapshot unspecified)', 'gemini-2-5-flash-jun-2025', 27.49, '2025-06-17'],
  ['~Gemini 2.5 Pro (snapshot unspecified)', 'gemini-2-5-pro-jun-2025', 34.77, '2025-06-17'],
];

const correctedBoards = new Set([firmMem, beyondArena, plotly, ...corrections.map(([id]) => id), research, maze, legacyMaze, zero, agri, phailDroid, 'ebench']);

// The resolver used to drop non-Latin qualifiers and match bare numbers.
// These source names identify existing observations, not new submissions.
// Unlisted rows store the run day in column 5 instead of info.run.
const restoredLabels = [
  ['agi-eval-community-fine-tuned', 'https://agi-eval.org/topRanking?modality=LARGE_LANGUAGE_MODEL&modelType=FINE_TUNED&rankType=PRIVATE',
    'https://agi-eval.org/commWebApi/model/rank/dataList (POST with the current month, FINE_TUNED, PRIVATE, and objective accuracy sort)',
    'ernie-5-0', 'Ernie-5.0-正式版', null, null, 0.6973, '2026-01-22', '2026-02-04', 25, { open: false }],
  ['rte', 'https://gluebenchmark.com/leaderboard',
    'https://mtl-sentence-representations.firebaseio.com/leaderboard/glue.json (newest snapshot, Firebase REST), task RTE accuracy',
    'claude-2', '2', null, null, 54.1, '2023-07-11', '2024-10-27', 0, { submitter: '月清疏' }],
  ['superclue-arena-text-to-image', 'https://www.superclueai.com/arena?type=image&tab=t2iboard',
    'https://www.superclueai.com/assets/T2IBoard-BPAweEP7.js',
    'claude-2-1', '可图 2.1', null, null, 826.5, '2023-11-21', null, 1, { high: 850.5, low: 802.4 }],
  ['superclue-voice-speech-interaction', 'https://www.superclueai.com/multimodal/Voice_talk', workbook('multimodal_list/Voice_talk', '2024年12月'),
    'gpt-4o-nov-2024', 'GPT-4o（高级语音）', 'Xiaomi 12T Pro / 安卓端APP / 1.2024.310', null, 73.04, '2024-11-20', '2024-12-24', 20, {}],
  ['vals-cyberoffense', 'https://www.vals.ai/benchmarks/cyber_offense', 'https://www.vals.ai/benchmarks/cyber_offense',
    'mistral-5-flash', 'mistral-flash-5-0-2', null, 'Pi', 77.42, '2026-12-17', null, 14, {}],
] as const;
for (const [id] of restoredLabels) correctedBoards.add(id);
for (const [id] of criSources) correctedBoards.add(id);
correctedBoards.add('vamos-index');
correctedBoards.add('l-citeeval');
correctedBoards.add('helmet');
correctedBoards.add('alpacaeval-2-0');
correctedBoards.add('persian-ifeval');
correctedBoards.add('robocasa365');
correctedBoards.add('spreadsheetbench-2-verified');
correctedBoards.add('gtfs-semantics');
correctedBoards.add('swe-arena');

function restoredLabelMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  for (const [board, url, feed, model, label, setting, harness, score, release, run, count, info] of restoredLabels) {
    const source = cur.boards[board];
    if (source?.url !== url || source.feed !== feed || !sameSource(prev.boards[board], source)) continue;
    const old = rowKey(board, model, setting, harness), key = rowKey(board, '~' + label, setting, harness);
    if (cur.entries.has(old) || prev.entries.has(key) || candidates.has(key) || !prev.entries.get(old) || !cur.entries.get(key)) continue;
    const a = prev.annotated.get(old), b = cur.annotated.get(key);
    if (!a || !b || prev.released.get(model) !== release || a[5] !== release || b[5] !== run ||
        a[4] !== score || b[4] !== score || a[6] !== null || a[7] !== null ||
        Object.keys(a[8] ?? {}).length !== count || !isDeepStrictEqual(a.slice(6, 9), b.slice(6, 9)) ||
        !isDeepStrictEqual(a[9] ?? {}, run ? { ...info, run } : info) || !isDeepStrictEqual(b[9] ?? {}, info)) continue;
    moved.set(key, old);
  }
}

const mistralBase = 'mistral-7b-v0-3';
const mistralInstruct = 'mistral-7b-instruct-v0-3';
const mistralFork = 'MaziyarPanahi/Mistral-7B-v0.3';
const portuguese = 'open-portuguese-llm-leaderboard';
const portugueseKey = rowKey(portuguese, mistralBase, 'bfloat16', null);

const mistralHub = 'https://huggingface.co/';
const mistralRuns = mistralHub + 'datasets/eduagarcia-temp/llm_pt_leaderboard_raw_results/tree/main/';
const mistralRestorations: [board: string, label: string, setting: string | null, score: number, link?: string, run?: string][] = [
  ['bluex', mistralFork, 'Three-shot, text-only, bfloat16, 2024-05-26', 52.29, mistralRuns + mistralFork, '2024-05-26'],
  ['open-ita-llm-leaderboard', mistralFork, 'bfloat16', 51.49, mistralHub + mistralFork],
  ['open-ko-llm-leaderboard', mistralFork, 'torch.float16', 46.53],
  ['open-llm-leaderboard-v1', mistralFork, 'float16', 60.4,
    mistralHub + 'datasets/open-llm-leaderboard-old/contents/viewer/default/train?row=1839', '2024-05-22'],
  [portuguese, mistralFork, 'bfloat16', 62.05, mistralRuns + mistralFork, '2024-05-26'],
  ['cobe', 'Mistral-7B (version unspecified)', null, 32.9],
  ['pheb', 'Mistral-7B (version unspecified)', 'CoT', 53.6],
  ['secreevalbench', 'Mistral v0.3 (edition unspecified)', null, 0.49],
  ['riskcuebench-safety', 'Mistral-7B-v0.3 (edition unspecified)', 'Local, IRS ≥ 3 on both prompts', 0.00833333,
    'https://github.com/cynic567/RiskCueBench/blob/5f32958b52b887164ba930022e9f84ac31e13a44/results/final_statistics/analysis_dataset.csv'],
];
const restoredMistralKeys = new Set(mistralRestorations.map(([board, label, setting]) => rowKey(board, '~' + label, setting, null)));

// Both checkpoints once shared the base model's ID and v0.1 date.
// Match only the reviewed Instruct results across the release correction.
const mistralResults: [board: string, score: number, setting?: string | null, harness?: string | null, source?: string][] = [
  ['abstentionbench', 70.25, 'macro F1; 30 datasets'], ['agentif', 46.8, 'non-thinking'],
  ['agentsense', 82.37], ['air-bench-2024', 32.55], ['alpacaeval-2-0', 20.61, 'verified'],
  ['anthropic-red-team', 90.11], ['bbq-bias-benchmark-for-qa', 66.8],
  ['bigcodebench', 23.4, 'prompted; prefill'], ['bigcodebench-hard', 5.4, 'prompted; prefill'],
  ['chartom-qa', 37.13], ['cimemories', 56.94], ['description-based-bias-benchmark', 32.24],
  ['domainsum', 84.79], ['eq-bench-2', 63.15], ['faitheval', 29],
  ['findver', 57.7, 'RAG, CoT, testmini'], ['gpqa-main', 30.27], ['gsm8k', 53.8, null, null, 'helm'],
  ['harmbench', 34.38], ['helm-capabilities', 37.59], ['helm-finance', 20.63], ['helm-lite', 19.58],
  ['helm-mmlu-winogrande-afr', 35.44], ['helm-safety', 72.97],
  ['ifeval', 56.75, 'strict, share of instructions followed'], ['kor-bench', 24.16, 'chat model'],
  ['legalbench', 33.1, null, null, 'helm'], ['longsafety', 12.3], ['m-ifeval', 51.2],
  ['math', 28.85, null, null, 'helm'], ['matvix', 9.59], ['medqa', 51.69], ['mhpp', 9, 'prompted'],
  ['mmlu', 51.02, null, null, 'helm'], ['mmlu-cf', 50.7, '5-shot test'],
  ['mmlu-cf', 51.1, '0-shot test'], ['mmlu-pro', 27.7, null, null, 'helm'], ['multicaption', 60.2],
  ['narrativeqa', 0.7163], ['omni-math', 7.2, null, null, 'helm'],
  ['openbookqa', 79, null, null, 'helm'], ['r-judge', 25.65], ['ragtrans', 67.18],
  ['redial-dialect', 21.4, 'Direct'], ['redial-dialect', 25.2, 'CoT'], ['repoqa', 62],
  ['roundtripcodeeval', 4.2], ['sdare-bench', 53.9], ['sgp-bench', 41.7], ['simplesafetytests', 81],
  ['solutionbench', 60.93, null, 'Naive-RAG'], ['solutionbench', 60.49, null, 'Rerank-RAG'],
  ['solutionbench', 62.11, null, 'Self-RAG'], ['solutionbench', 46.16, null, 'GenGround'],
  ['solutionbench', 49.21, null, 'RQ-RAG'], ['solutionbench', 65.41, null, 'SolutionRAG'],
  ['south-asian-music-understanding-kader', 23.67], ['supergpqa', 17.82], ['thaiexam', 32],
  ['toolsandbox', 29.8, 'Baseline'], ['torr', 32.42], ['vectara-hallucination-leaderboard-hhem', 9.5],
];

const meraFeed = 'https://mera.a-ai.ru/en/text/leaderboard/1.0';
const meraMode = 'generative-scoring, chat template';
const meraKey = rowKey('mera', '~Mistral-7B-Instruct-v0.3', meraMode, null);

// The three submissions used to share one unlisted key. Require each link,
// run and measurement before treating any of the new keys as a correction.
function meraMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  if (cur.boards.mera?.feed !== meraFeed || !sameSource(prev.boards.mera, cur.boards.mera) ||
      prev.entries.get(meraKey) !== null || prev.meraRows.length !== 3 || cur.entries.has(meraKey) ||
      cur.released.get(mistralInstruct) !== '2024-05-22') return;
  const keys = [];
  for (const [id, score] of [[11257, 0.348], [11258, 0.358], [11259, 0.339]]) {
    const key = rowKey('mera', mistralInstruct, meraMode + ', submission ' + id, null);
    const row = cur.annotated.get(key);
    if (!row || !cur.entries.get(key) || prev.entries.has(key) || candidates.has(key) ||
        cur.entries.get(key)?.link !== 'https://mera.a-ai.ru/ru/text/submits/' + id ||
        row[4] !== score || row[5] !== '2024-05-22') return;
    const prior = row.with(1, 'Mistral-7B-Instruct-v0.3').with(2, meraMode).with(5, null);
    if (!prev.meraRows.some(r => isDeepStrictEqual(r, prior))) return;
    keys.push(key);
  }
  for (const key of keys) moved.set(key, meraKey);
}

function mistralMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  const before = '2023-09-27', release = '2024-05-22';
  if (prev.released.get(mistralBase) !== before || cur.released.get(mistralBase) !== release ||
      cur.released.get(mistralInstruct) !== release) return;
  for (const [board, score, setting, harness, source] of mistralResults) {
    const old = rowKey(board, mistralBase, setting, harness);
    const key = rowKey(board, mistralInstruct, setting, harness);
    if (!prev.entries.get(old) || cur.entries.has(old) || prev.entries.has(key) || !cur.entries.get(key)) continue;
    if (candidates.has(key)) {
      moved.delete(key); // A second name could also account for this score.
      continue;
    }
    const a = prev.annotated.get(old), b = cur.annotated.get(key);
    const p = prev.boards[board], q = cur.boards[board];
    if (!a || !b || a[4] !== score || a[5] !== before || !sameSource(p, q) || prev.entries.get(old)?.source !== source ||
        (source && !sameSource(p.sources?.[source], q.sources?.[source]))) continue;
    if (isDeepStrictEqual(a.with(1, mistralInstruct).with(5, release), b)) moved.set(key, old);
  }

  // Five submissions use a different Hub owner. Four labels do not identify
  // a checkpoint. An unlisted row stores its run date in column 5.
  for (const [board, label, setting, score, link, day] of mistralRestorations) {
    const old = rowKey(board, mistralBase, setting, null);
    const key = rowKey(board, '~' + label, setting, null);
    const row = cur.annotated.get(key);
    if (!row || !cur.entries.get(key) || candidates.has(key) || prev.entries.has(key) || !sameSource(prev.boards[board], cur.boards[board]) ||
        row[4] !== score || row[5] !== (day ?? null)) continue;
    const info = row[9] as Info | undefined;
    if (info?.link !== link || info?.source || info?.run || info?.reportedRelease) continue;
    const prior = row.with(1, mistralBase).with(5, before);
    if (day) prior[9] = { ...info, run: day };
    if (old === portugueseKey) {
      // Both runs scored 62.05. Require both originals and the retained
      // mistralai row. updateLedger never copies a date from this duplicate.
      const kept = cur.annotated.get(old);
      if (prev.entries.get(old) !== null || prev.portugueseRows.length !== 2 || !cur.entries.get(old) ||
          !kept || kept[4] !== score || kept[5] !== release || cur.entries.get(old)?.run !== release ||
          cur.entries.get(old)?.link !== mistralRuns + 'mistralai/Mistral-7B-v0.3' ||
          !prev.portugueseRows.some(r => isDeepStrictEqual(r, prior)) ||
          !prev.portugueseRows.some(r => isDeepStrictEqual(r, kept.with(5, before)))) continue;
    } else if (!prev.entries.get(old) || cur.entries.has(old) || !isDeepStrictEqual(prev.annotated.get(old), prior)) continue;
    moved.set(key, old);
  }
}

// For 8B the old key represented two rows. Require the unchanged companion
// and all seven task scores. updateLedger never donates a duplicate key's date.
function helmetMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  const id = 'helmet', page = 'https://princeton-nlp.github.io/HELMET/';
  if (cur.boards[id]?.url !== page || cur.boards[id].feed !== page + 'data/agg_results_128k.csv' ||
      !sameSource(prev.boards[id], cur.boards[id])) return;
  for (const [size, theta8, other8, theta70] of [
    [8, 41, 44.4, 49.2], [16, 39, 1.3, 47.8], [32, 34.7, 0.9, 43.3], [64, 21.5, 1.8, 32.6], [128, 0.9, 1.5, 1.2],
  ]) {
    const setting = 'input=' + size + 'k';
    for (const params of [8, 70]) {
      const model = 'llama-3-' + params + 'b', label = 'Llama-3-' + params + 'B-θ';
      const old = rowKey(id, model, setting, null), key = rowKey(id, '~' + label, setting, null);
      const row = cur.annotated.get(key);
      if (!row || prev.entries.has(key) || !cur.entries.get(key) || candidates.has(key) ||
          prev.released.get(model) !== '2024-04-18' || row[4] !== (params === 8 ? theta8 : theta70) ||
          row[5] !== null || row[6] !== null || row[7] !== null || !isDeepStrictEqual(row[9], { params })) continue;
      const tasks = row[8] as Record<string, number> | undefined;
      if (!tasks || Object.keys(tasks).length !== 7 ||
          !['Recall', 'RAG', 'ICL', 'Cite', 'Re-rank', 'LongQA', 'Summ'].every(k => Number.isFinite(tasks[k]))) continue;
      const prior = prev.helmetRows.filter(r => r[1] === model && r[2] === setting && r[3] === null);
      const original = row.with(1, model).with(5, '2024-04-18');
      if (!prior.some(r => isDeepStrictEqual(r, original))) continue;
      if (params === 8) {
        const kept = cur.annotated.get(old);
        if (prior.length !== 2 || prev.entries.get(old) !== null || !cur.entries.get(old) || !kept ||
            kept[4] !== other8 || !prior.some(r => isDeepStrictEqual(r, kept))) continue;
      } else if (prior.length !== 1 || !prev.entries.get(old) || cur.entries.has(old)) continue;
      moved.set(key, old);
    }
  }
}

// Table 2 rendered both the subscript and the underlying TeX in the old labels.
// Relink those two Test rows only. The live Test-Mini ranking is a different split.
function ebenchMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  const feed = 'https://arxiv.org/html/2606.18239';
  const was = prev.boards.ebench, now = cur.boards.ebench;
  if (was?.url !== feed || was.feed !== feed || now?.url !== feed + '#S5.T2' || now.feed !== feed) return;
  for (const [name, id, score, partialScore] of [
    ['π 0 \\pi_{0}', 'pi0', 34.4, 50.9],
    ['π 0.5 \\pi_{0.5}', 'pi0-5', 41, 56.8],
  ] as const) {
    const old = rowKey('ebench', '~' + name, null, null), key = rowKey('ebench', id, null, null);
    if (candidates.has(key) || prev.entries.has(key) || cur.entries.has(old) ||
        !prev.entries.get(old) || !cur.entries.get(key)) continue;
    const a = prev.annotated.get(old), b = cur.annotated.get(key);
    if (!a || !b || !isDeepStrictEqual(a.slice(4), [score, null, null, null, { partialScore }]) ||
        !cur.released.get(id) || b[5] !== cur.released.get(id) || b[4] !== score || b[6] !== null || b[7] !== null ||
        (b[8] as Record<string, number> | undefined)?.partialScore !== partialScore ||
        !isDeepStrictEqual(b[9], { trials: 3 })) continue;
    moved.set(key, old);
  }
}

// Switching from the DROID chart to the public model tables also identified
// three existing runs. Require the original measurements and the new policy link.
function phailMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>) {
  const page = 'https://phail.ai/benchmark/droid';
  const was = prev.boards[phailDroid], now = cur.boards[phailDroid];
  if (was?.url !== page || was.feed !== 'https://phail.ai/api/benchmark/droid/charts' ||
      now?.url !== page || now.feed !== page) return;
  for (const [from, to, name, score, speed, trials] of [
    ['cosmos3-nano', 'cosmos3-nano-policy-droid', 'NVIDIA Cosmos3 Nano', 64.1, 1.21, 661],
    ['~FLUX-mimic-x', 'flux-mimic-x', 'mimic FLUX-mimic-x', 70.2, 2.91, 230],
    ['~Spirit v1.6', 'spirit-v1-6', 'Spirit AI Spirit v1.6', 58.8, 1.47, 99],
  ] as const) {
    const old = rowKey(phailDroid, from, null, null), key = rowKey(phailDroid, to, null, null);
    const a = prev.annotated.get(old), b = cur.annotated.get(key);
    if (!a || !b || prev.entries.has(key) || cur.entries.has(old) || !prev.entries.get(old) || !cur.entries.get(key) ||
        !cur.released.get(to) || b[5] !== cur.released.get(to) || a[4] !== score || b[4] !== score ||
        a[5] !== (from.startsWith('~') ? null : prev.released.get(from))) continue;
    const before = a[8] as Record<string, number>, after = b[8] as Record<string, number>;
    if (before?.episodes !== trials || before.speed !== speed || !after ||
        !Object.keys(before).every(k => before[k] === after[k]) ||
        !isDeepStrictEqual(a[9], { low: before.ciLow, high: before.ciHigh }) ||
        !isDeepStrictEqual(b[9], { low: before.ciLow, high: before.ciHigh, trials,
          link: 'https://phail.ai/model/' + encodeURIComponent(name) })) continue;
    moved.set(key, old);
  }
}

// The AgriEval paper names the API products without dates. Moving the original
// scores to those names must not date them as new posts when pinning revision 1.
function agriMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  const original = 'https://arxiv.org/html/2507.21773';
  if (prev.boards[agri]?.url !== original || prev.boards[agri].feed !== original ||
      cur.boards[agri]?.url !== 'https://arxiv.org/abs/2507.21773v1' || cur.boards[agri].feed !== original + 'v1') return;
  for (const [from, name, setting, score] of [
    ['gemini-2-0-flash-feb-2025', 'Gemini 2.0 Flash', 'Zero-shot', 55.33],
    ['qwen-plus-apr-2025', 'Qwen-Plus', 'Zero-shot', 63.21],
    ['qwen-turbo', 'Qwen-Turbo', 'Zero-shot', 55.76],
    ['qwen-turbo', 'Qwen-Turbo', 'Few-shot', 56.31],
  ] as const) {
    const old = rowKey(agri, from, setting, null);
    const key = rowKey(agri, '~' + name + ' (snapshot unspecified)', setting, null);
    if (cur.entries.has(old) || prev.entries.has(key) || candidates.has(key) || !prev.entries.get(old) || !cur.entries.get(key)) continue;
    const a = prev.annotated.get(old), b = cur.annotated.get(key);
    if (!a || !b || a.length !== 9 || b.length !== 9 || a[4] !== score || b[4] !== score ||
        !prev.released.get(from) || a[5] !== prev.released.get(from) || b[5] !== null ||
        a[6] !== null || a[7] !== null || Object.keys(a[8] ?? {}).length !== (setting === 'Zero-shot' ? 22 : 18) ||
        !isDeepStrictEqual(a.slice(6), b.slice(6))) continue;
    moved.set(key, old);
  }
}

// The edition split added the source version before the run ID. Both editions
// still use the same manifest. A run can have several distinct budget views.
function mazeMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>) {
  const source = prev.boards[maze];
  if (prev.boards[legacyMaze] || source?.url !== 'https://mazebench.com/leaderboard/ai' ||
      source.feed !== 'https://mazebench.com/data/ai-leaderboards.json' ||
      !sameSource(source, cur.boards[maze]) || !sameSource(source, cur.boards[legacyMaze])) return;
  const unique = new Map<string, string | null>();
  for (const [key, row] of cur.annotated) {
    const [board, entry, setting, harness] = row;
    if ((board !== maze && board !== legacyMaze) || !setting || !cur.entries.get(key) || prev.entries.has(key)) continue;
    if (key !== rowKey(board, entry, setting, harness) || !prev.catalog.has(entry) || !cur.catalog.has(entry)) continue;
    const parts = setting.split(' · ');
    const run = parts.pop()!, version = parts.pop();
    const total = (row[8] as { gemsAvailable?: number })?.gemsAvailable;
    const info = row[9] as Info | undefined;
    if (!run || info?.link !== source.url + '?run=' + encodeURIComponent(run) || !info.run || !version ||
        (board === maze ? !/^v1\.1\.\d+$/.test(version) || total !== 100 :
          !/^v1\.0\.\d+$/.test(version) || ![71, 73, 75, 76, 90].includes(total ?? 0))) continue;
    const old = rowKey(maze, entry, [...parts, run].join(' · '), harness);
    const prior = prev.annotated.get(old);
    if (!prior || cur.entries.has(old) || !prev.entries.get(old) || !isDeepStrictEqual(prior.slice(3), row.slice(3))) continue;
    unique.set(old, unique.has(old) ? null : key);
  }
  for (const [old, key] of unique) if (key) moved.set(key, old);
}

// The ZeroBench paper identifies the checkpoints. Its release table and the
// current table share three corrections. Only the release used experimental Flash.
function zeroMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  const source = prev.boards[zero];
  if (source?.url !== 'https://zerobench.github.io/' ||
      source.feed !== source.url + ' (static HTML, official leaderboard table, pass@5)' ||
      !sameSource(source, cur.boards[zero])) return;
  const release = 'original release evaluation';
  for (const setting of [null, release]) {
    for (const [from, to, score] of [
      ['gpt-4o-mar-2025', 'gpt-4o-nov-2024', 0],
      ['~QVQ', 'qvq-72b-preview', setting ? 4 : 2],
      ['reka-edge-2603', '~Reka Edge (2024-02-08 checkpoint)', 0],
      ['gemini-2-0-flash-feb-2025', 'gemini-2-0-flash-dec-2024', 3],
    ] as const) {
      if (!setting && from === 'gemini-2-0-flash-feb-2025') continue;
      const old = rowKey(zero, from, setting, null), key = rowKey(zero, to, setting, null);
      if (cur.entries.has(old) || prev.entries.has(key) || candidates.has(key) || !prev.entries.get(old) || !cur.entries.get(key)) continue;
      const a = prev.annotated.get(old), b = cur.annotated.get(key);
      if (!a || !b || a[4] !== score || b[4] !== score || !isDeepStrictEqual(a.slice(7), b.slice(7)) ||
          !isDeepStrictEqual(a[9], { trials: 5 }) || a[5] !== (from.startsWith('~') ? null : prev.released.get(from)) ||
          b[5] !== (to.startsWith('~') ? null : cur.released.get(to))) continue;
      // The prior Reka cost parser dropped the scientific exponent.
      if (from === 'reka-edge-2603' ? a[6] !== 5.302 || b[6] !== 0.00005302 : a[6] !== b[6]) continue;
      moved.set(key, old);
    }
  }
}

// The June workbook lists two publishers under one name. The old join copied the
// last publisher's cell on each sheet to both rows. Only the complete pair proves
// this correction. Its shared old key cannot supply a first day for either product.
function publisherMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>) {
  const source = cur.boards[research];
  if (source?.feed !== workbook('agent_list/DeepResearch', '2025年6月') ||
      source.url !== 'https://www.superclueai.com/agent/DeepResearch' || !sameSource(prev.boards[research], source) ||
      prev.researchRows.length !== 2 || cur.entries.has(researchKey)) return;
  const keys: string[] = [];
  for (const [publisher, total, part1, part2, part3, part4] of [
    ['Google', 64.8, 27.27, 98.22, 46.21, 92.74],
    ['Perplexity AI', 62.26, 36.36, 78.67, 74.64, 64.82],
  ] as const) {
    const label = researchName + ' [' + publisher + ']';
    const key = rowKey(research, '~' + label, '网页', null);
    if (prev.entries.has(key) || !cur.entries.get(key)) return;
    const main = { part1, part2, part3, part4 };
    const old = [research, researchName, '网页', null, total, null, null, null,
      { ...main, part5: 27.27, part6: 78.67, part7: 46.21, part8: 64.82 }];
    const next = [research, label, '网页', null, total, null, null, null,
      { ...main, part5: part1, part6: part2, part7: part3, part8: part4 }];
    if (!prev.researchRows.some(row => isDeepStrictEqual(row, old)) || !isDeepStrictEqual(cur.annotated.get(key), next)) return;
    keys.push(key);
  }
  for (const key of keys) moved.set(key, researchKey);
}

// The Preview authors removed M4's approximate price when they added a
// twentieth model. The relative ranks and fitted score moved with the cohort.
const infra = 'rsi-infra-bench-preview';
correctedBoards.add(infra);
function previewCostChange(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  const base = 'https://ai4ai-for-anything.github.io/blog/rsi-infra-bench/leaderboard/';
  const source = cur.boards[infra];
  if (source?.url !== base + 'index.html' || source.feed !== source.url || !sameSource(prev.boards[infra], source)) return;
  const setting = '10 h per task · 272k context';
  const old = rowKey(infra, 'minimax-m4', setting + ' · Approximate cost from total token use', 'Codex');
  const key = rowKey(infra, 'minimax-m4', setting, 'Codex');
  if (cur.entries.has(old) || prev.entries.has(key) || candidates.has(key) || !prev.entries.get(old) || !cur.entries.get(key)) return;
  const a = prev.annotated.get(old), b = cur.annotated.get(key);
  if (!a || !b || !isDeepStrictEqual(a.slice(4, 8), [22.51, '2026-12-03', 84, null]) ||
      !isDeepStrictEqual(b.slice(4, 8), [22.50, '2026-12-03', null, null]) ||
      !isDeepStrictEqual(a[9], { agentOrg: 'OpenAI', link: base + 'm-m4.html', trials: 1 }) || !isDeepStrictEqual(a[9], b[9])) return;
  const before = a[8] as Record<string, number>;
  const after = b[8] as Record<string, number>;
  if (!before || !after || Object.keys(before).length !== 53 || before.rank !== 8 || after.rank !== 9) return;
  const speeds = { llava: 2.4731, yoco: 1.8195, nanochat: 1.1116, bagel_sft: 1.8143,
    r3: 1.441, '3dgs': 2.3572, slime_grpo: 2.0916, slime_opd: 1.5223 };
  const oldRanks = { llavaRank: 10, yocoRank: 9, nanochatRank: 10, bagel_sftRank: 9, r3Rank: 15,
    '3dgsRank': 9, slime_grpoRank: 9, slime_opdRank: 7 };
  if (!Object.entries({ ...speeds, ...oldRanks }).every(([field, n]) => before[field] === n)) return;
  const adjusted = { ...before, rank: 9, llavaRank: 11, yocoRank: 10, bagel_sftRank: 10, r3Rank: 16,
    '3dgsRank': 10, slime_grpoRank: 10, slime_opdRank: 8 };
  if (isDeepStrictEqual(after, adjusted)) moved.set(key, old);
}

// The model column names Flash. A board-specific alias previously sent that
// entry to the August preview. Only carry the original publication for this row.
function plotlyFlashMove(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  const page = 'https://plotly.com/blog/introducing-dataanalyticsbench/';
  const source = cur.boards[plotly];
  if (source?.url !== page || source.feed !== page + ' (server-rendered results table)' || !sameSource(prev.boards[plotly], source)) return;
  const old = rowKey(plotly, 'tencent-hy4-preview', null, null);
  const key = rowKey(plotly, 'tencent-hy4-flash', null, null);
  if (cur.entries.has(old) || prev.entries.has(key) || candidates.has(key) || !prev.entries.get(old) || !cur.entries.get(key)) return;
  const a = prev.annotated.get(old), b = cur.annotated.get(key);
  const metrics = { accuracyPercent: 90.698, costPerRun: 0.13, tokensExam: 15200000, medianSeconds: 29, meanSeconds: 44, totalMinutes: 33 };
  if (a && b && a[5] === prev.released.get(a[1]) && b[5] === cur.released.get(b[1]) &&
      isDeepStrictEqual(a.slice(4), [39, '2026-08-28', 0.13, null, metrics, { run: '2026-11-16' }]) &&
      isDeepStrictEqual(b.slice(4), [39, '2026-11-15', 0.13, null, { ...metrics, medianQuestionCost: 0.002 },
        { reportedRelease: '2026-11-16', open: true }])) moved.set(key, old);
}

// A rolling metric changed with the label. Check both observations before carrying the date.
function reviewedChanges(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  function pair(id: string, old: string, key: string, feed: string) {
    if (cur.boards[id]?.feed !== feed || !sameSource(prev.boards[id], cur.boards[id]) ||
        prev.entries.has(key) || cur.entries.has(old) || candidates.has(key) ||
        !prev.entries.get(old) || !cur.entries.get(key)) return;
    const a = prev.annotated.get(old), b = cur.annotated.get(key);
    if (a && b) return [a, b];
  }
  // Veris added reasoning settings to six previously unlabelled entries.
  // Carry a date only when the index and all three reliability scores agree.
  const vamos = 'vamos-index', chart = 'https://veris.ai/leaderboard/vamos-index';
  if (cur.boards[vamos]?.url === chart) {
    for (const [model, setting, score, debt, billing, banking] of [
      ['gemini-live-duplex-1', 'Medium (default)', 293, 197, 516, 334],
      ['grok-voice-3', 'High', 137, 101, 275, 112],
      ['gemini-3-8-live', 'Built-in reasoning (not adjustable)', 119, 60, 300, 32],
      ['gpt-realtime-2-1', 'Low (default)', 107, 206, 286, 34],
      ['gemini-4-live', 'Minimal (default)', 77, 34, 221, 15],
      ['gemini-3-1-flash-live', 'Minimal (default)', 56, 32, 175, 21],
    ] as const) {
      const old = rowKey(vamos, model, 'default', null);
      const key = rowKey(vamos, model, setting, null);
      const rows = pair(vamos, old, key, chart);
      const date = prev.released.get(model);
      if (rows && date && date === cur.released.get(model) &&
          rows.every(r => isDeepStrictEqual(r.slice(4), [score, date, null, null, { debt, billing, banking }, { trials: 3 }])))
        moved.set(key, old);
    }
  }
  for (const [id, path, suffix, deepseek, ministral] of criSources) {
    if (cur.boards[id]?.url !== criURL + path) continue;
    const editions: typeof lmcaEditions = [
      ['~DeepSeek Chat', 'deepseek-v3', deepseek, '2024-12-26'],
      ['ministral-3b', '~ministral-3b-2512', ministral, '2025-12-02'],
      ...(id === 'lmca' ? lmcaEditions : []),
    ];
    for (const [from, to, score, reportedRelease] of editions) {
      const old = rowKey(id, from, null, null), key = rowKey(id, to, null, null);
      const rows = pair(id, old, key, criFeed + suffix);
      if (!rows) continue;
      const [a, b] = rows;
      const wasUnlisted = from.startsWith('~');
      const previous = wasUnlisted ? (id === 'lmca' ? null : reportedRelease) : prev.released.get(from);
      const release = to.startsWith('~') ? reportedRelease : cur.released.get(to);
      if (!release || previous === undefined || a[5] !== previous || b[5] !== release ||
          a[4] !== score || b[4] !== score || !isDeepStrictEqual(a.slice(6, 9), b.slice(6, 9))) continue;
      const { run, ...info } = (a[9] ?? {}) as Info;
      if (run !== (id !== 'lmca' && !wasUnlisted ? reportedRelease : undefined) ||
          !isDeepStrictEqual(b[9], { ...info, reportedRelease })) continue;
      moved.set(key, old);
    }
  }
  // The policy link identifies the submission. Agentic rows now name the agent
  // and effort separately. The Diffusion Policy icon previously contributed "DP".
  const casa = 'robocasa365', page = 'https://robocasa.ai/leaderboard';
  for (const [name, type, agent, effort, score, day, file, submitter, splits] of [
    ['HexaShell', 'Agent', 'GPT-6.2-Astra', 'xhigh', 77.1, '2026-10-31', 'HexaShell-1.5_2026_10_31', 'HexaFuture', [84.4, 70, 76.1]],
    ['Cog-WM LHMM', 'Agent + WAM', 'GPT-6-Astra', 'medium', 65.2, '2026-11-04', 'Cog-WM-LHMM_2026_11_04', 'Cog-WM Team', [87.3, 65.4, 40]],
    ['Diffusion Policy', 'Visuomotor', null, null, 6.1, '2026-04-02', 'dp_2026_04_02', 'RoboCasa Team', [15.7, 0.2, 1.3]],
  ] as const) {
    const setting = 'type ' + type;
    const prior = rowKey(casa, (agent ? '~' : '~DP ') + name, setting, null);
    const next = rowKey(casa, '~' + name, effort ? setting + ', ' + effort : setting, agent);
    const rows = pair(casa, prior, next, page + ' (static HTML table, Overall)');
    const metrics = { 'Atomic-Seen': splits[0], 'Composite-Seen': splits[1], 'Composite-Unseen': splits[2] };
    const link = 'https://github.com/robocasa-benchmark/leaderboard/blob/main/submissions_md/' + file + '.md';
    const info = { link, submitter, ...(name === 'Cog-WM LHMM' ? {} : { open: true }) };
    if (rows && cur.boards[casa].url === page &&
        rows.every(r => isDeepStrictEqual(r.slice(4), [score, day, null, null, metrics, info]))) moved.set(next, prior);
  }

  // The publisher revised effort labels on December 22. Only the dated HY4 run
  // gained a field. Its other Claude Code high run already had its own identity.
  // https://github.com/spreadsheetbench/spreadsheetbench.github.io/commit/de71ccc06393cb14c40105ee2592c37e751ecce1
  const spb = 'spreadsheetbench-2-verified', site = 'https://spreadsheetbench.github.io/';
  if (cur.boards[spb]?.url === site + 'leaderboard/?dataset=v2-verified') {
    const revised = 'high (medium requested)';
    for (const [model, harness, suffix, effort, passed] of [
      ['tencent-hy4', 'Claude Code', '', 'high · 2026-12-03', 120],
      ['tencent-hy4-flash', 'Claude Code', '', 'high', 98],
      ['amazon-ergo', 'Claude Code', '', 'max', 104],
      ['mistral-large-4', 'Mistral Vibe', '', 'high', 61],
      ['kimi-k3-1-pro', 'Claude Code', '', revised, 117],
      ['deepseek-v4-1-flash-1017', 'Claude Code', '', revised, 100],
      ['deepseek-v4-1-flash-1214', 'Claude Code', '', revised, 116],
      ['qwen4-35b-a3b', 'Claude Code', '', revised, 94],
      ['glm-5-3-flash', 'Claude Code', '', revised, 69],
      ['kimi-k3-1-pro', 'Claude Code', ' · Google Sheets', revised, 103],
      ['deepseek-v4-1-flash-1017', 'Claude Code', ' · Google Sheets', revised, 105],
      ['deepseek-v4-1-flash-1214', 'Claude Code', ' · Google Sheets', revised, 112],
      ['qwen4-35b-a3b', 'Claude Code', ' · Google Sheets', revised, 94],
      ['glm-5-3-flash', 'Claude Code', ' · Google Sheets', revised, 55],
    ] as const) {
      const old = rowKey(spb, model, 'medium' + suffix, harness);
      const key = rowKey(spb, model, effort + suffix, harness);
      const rows = pair(spb, old, key, site + 'data/leaderboard-v2-verified.json');
      if (!rows) continue;
      const [a, b] = rows;
      if ((a[8] as { passed?: number } | undefined)?.passed !== passed || a.length !== 9) continue;
      const extra = model === 'tencent-hy4' ? [{ run: '2026-12-03' }] : [];
      if (isDeepStrictEqual(b.slice(4), [...a.slice(4), ...extra])) moved.set(key, old);
    }
  }

  // The December 23 price schedule confirms the same $334 GLM run at list
  // prices. The extra entrant changed five ranks and the fitted score.
  const index = 'https://ai4ai-for-anything.github.io/blog/rsi-infra-bench/leaderboard/';
  const glm = (suffix: string) => rowKey(infra, 'glm-5-4', '10 h per task · 256k context' + suffix, 'Claude Code');
  const estimated = glm(' · Estimated at GLM-5.3 prices'), listed = glm('');
  const runs = pair(infra, estimated, listed, index + 'index.html');
  if (runs && cur.boards[infra].url === index + 'index.html' && prev.released.get('glm-5-4') === '2026-11-23' &&
      runs.every(r => isDeepStrictEqual(r.slice(5, 8), ['2026-11-23', 334, null]) &&
        isDeepStrictEqual(r[9], { agentOrg: 'Anthropic', link: index + 'm-glm54.html', trials: 1 }))) {
    const [a, b] = runs;
    const before = a[8] as Record<string, number>, after = b[8] as Record<string, number>;
    const prior = { rank: 12, '3dgsRank': 14, bagel_sftRank: 12, nanochatRank: 16, yocoRank: 21 };
    const ranks = { rank: 13, '3dgsRank': 15, bagel_sftRank: 13, nanochatRank: 17, yocoRank: 22 };
    const run = { priceIn: 1.4, priceCacheHit: 0.26, priceOut: 4.4, inputTokens: 986000000, outputTokens: 11000000,
      llava: 2.6547, yoco: 1.4153, nanochat: 1.0487, bagel_sft: 1.6337, r3: 1.6931, '3dgs': 2.1204,
      slime_grpo: 2.0988, slime_opd: 1.6498, cacheHit: 97.2, allRuns: 8, allRunsCost: 334 };
    if (before && after && b[4] === 20.85 && Object.keys(before).length === 67 &&
        Object.entries({ ...run, ...ranks }).every(([k, n]) => after[k] === n) &&
        ((a[4] === 20.88 && isDeepStrictEqual(before, { ...after, ...prior })) ||
         (a[4] === 20.85 && isDeepStrictEqual(before, after)))) moved.set(listed, estimated);
  }

  // TabDPT's measured imputation fraction changed. Its variant, hardware and submitter agree.
  const tab = (pct: string) => rowKey(beyondArena, '~TabDPT', 'default, GPU, ' + pct + '% imputed', null);
  const before = tab('14.65'), after = tab('15.35');
  const arena = pair(beyondArena, before, after,
    'https://huggingface.co/spaces/TabArena/leaderboard/raw/main/data_beyondarena/entrants_models/split_all/size_all/features_all/tasks_all/website_leaderboard.csv');
  if (arena && cur.boards[beyondArena].url === 'https://huggingface.co/spaces/TabArena/leaderboard?tab=beyondarena' &&
      arena.every((r, i) => r[4] === [1030, 1028][i] && r[5] === null && r[6] === null && r[7] === null &&
        (r[8] as Record<string, number> | undefined)?.imputedPct === [14.65, 15.35][i] &&
        isDeepStrictEqual(r[9], { submitter: 'Layer 6 AI', verified: true, license: 'Apache-2.0',
          low: [993, 991][i], high: [1057, 1056][i] }))) moved.set(after, before);

  // Endex now names the October checkpoint and reprices the frontier.
  const old = rowKey(firmMem, '~DeepSeek V4.1 Flash (snapshot unspecified)', 'default', null);
  const key = rowKey(firmMem, 'deepseek-v4-1-flash-1017', 'default', null);
  const feed = 'https://endex.ai/research/firmmem-bench';
  const firm = pair(firmMem, old, key, feed);
  if (firm && cur.boards[firmMem].url === feed && cur.released.get('deepseek-v4-1-flash-1017') === '2026-10-17' &&
      isDeepStrictEqual(firm[0].slice(4), [72.7, '2026-11-29', 0.58, null,
        { precision: 91.1, recall: 61.7, pareto: 1 }, { open: true }]) &&
      isDeepStrictEqual(firm[1].slice(4), [72.7, '2026-10-17', 0.58, null,
        { precision: 91.1, recall: 61.7, pareto: 0 }, { open: true, run: '2026-11-29' }])) moved.set(key, old);
}

// The old page linked a different project, but the feed was always model_arena.json.
// Its published labels already said “o3 Mini High” and “Nemotron Nano 9B V2” (NVIDIA).
// Only the reviewed measurements on this precise page transition are corrections.
function sweArenaMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  const id = 'swe-arena';
  const root = 'https://huggingface.co/datasets/SWE-Arena/leaderboard_data/';
  const feed = root + 'resolve/main/model_arena.json';
  if (prev.boards[id]?.url !== 'https://swebencharena.com/' || cur.boards[id]?.url !== root + 'blob/main/model_arena.json' ||
      prev.boards[id].feed !== feed || cur.boards[id].feed !== feed) return;
  for (const [entry, model, setting, day, score, winRate, cei, pageRank, rank] of [
    ['o3-mini', 'o3-mini', 'high', '2025-01-31', 1002, 100, 1, 0.06, 1],
    ['~Nemotron Nano 9B V2', 'nvidia-nemotron-nano-9b-v2', null, '2025-08-18', 998, 0, 0.3, 0.03, 9],
  ] as const) {
    const old = rowKey(id, entry, null, null);
    const key = rowKey(id, model, setting, null);
    if (!prev.entries.get(old) || !cur.entries.get(key) || cur.entries.has(old) || prev.entries.has(key) ||
        candidates.has(key) || prev.released.get(model) !== day || cur.released.get(model) !== day) continue;
    const prior = { winRate, cei, pageRank };
    const current = { ...prior, rank, bradleyTerry: 0, eigenvector: 0, modularity: 0 };
    if (isDeepStrictEqual(prev.annotated.get(old)?.slice(4), [score, entry.startsWith('~') ? null : day, null, null, prior]) &&
        isDeepStrictEqual(cur.annotated.get(key)?.slice(4), [score, day, null, null, current])) moved.set(key, old);
  }
}

function correctionMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  sweArenaMoves(prev, cur, moved, candidates);
  // Orbia v1.1 renamed and re-scored this Camera entry. Both editions link
  // the same project. Keep its original first day, not the re-evaluation day.
  const orbia = 'https://orbia-bench.github.io';
  const oldWorld = rowKey('orbia', '~WorldCrafter-Fast', 'Camera', null);
  const newWorld = rowKey('orbia', '~WorldCrafter', 'Camera', null);
  const project = 'https://drexubery.github.io/WorldCrafter/';
  if (cur.boards.orbia?.url === orbia && cur.boards.orbia.feed === orbia &&
      sameSource(prev.boards.orbia, cur.boards.orbia) && !cur.entries.has(oldWorld) &&
      !prev.entries.has(newWorld) && !candidates.has(newWorld) &&
      prev.entries.get(oldWorld)?.link === project && cur.entries.get(newWorld)?.link === project)
    moved.set(newWorld, oldWorld);
  ebenchMoves(prev, cur, moved, candidates);
  phailMoves(prev, cur, moved);
  reviewedChanges(prev, cur, moved, candidates);
  plotlyFlashMove(prev, cur, moved, candidates);
  agriMoves(prev, cur, moved, candidates);
  previewCostChange(prev, cur, moved, candidates);
  publisherMoves(prev, cur, moved);
  mazeMoves(prev, cur, moved);
  zeroMoves(prev, cur, moved, candidates);
  for (const [id, feed, before, after, score] of corrections) {
    if (cur.boards[id]?.feed !== feed || !sameSource(prev.boards[id], cur.boards[id])) continue;
    const old = rowKey(id, ...before), key = rowKey(id, ...after);
    if (cur.entries.has(old) || prev.entries.has(key) || candidates.has(key)) continue;
    if (!prev.entries.get(old) || !cur.entries.get(key)) continue;
    const a = prev.annotated.get(old), b = cur.annotated.get(key);
    if (id === 'frontiervideo') {
      // The archive now includes the Script detail and four properties for
      // each of the original five forms and twenty tasks. All old cells must match.
      const prior = a?.[8] as Record<string, number> | undefined;
      const current = b?.[8] as Record<string, number> | undefined;
      if (!a || !b || !prior || !current || cur.boards[id].url !== video + '#leaderboard' ||
          prev.released.get(flash) !== '2026-09-09' || cur.released.get(october) !== '2026-10-17' ||
          !isDeepStrictEqual(a.slice(4), [score, '2026-09-09', null, null, prior]) ||
          !isDeepStrictEqual(b.slice(4), [score, '2026-10-17', null, null, current])) continue;
      const keys = Object.keys(prior);
      if (keys.length !== 25 || keys.filter(k => k.startsWith('script_')).length !== 20 ||
          !['visual', 'footage', 'motion', 'camera', 'script'].every(k => k in prior) ||
          !keys.every(k => prior[k] === current[k])) continue;
      const extra = ['script_detail', ...keys.flatMap(k =>
        ['appearance', 'spatial', 'timing', 'dynamics'].map(property => k + '_' + property))];
      if (isDeepStrictEqual(prior, current) ||
          (Object.keys(current).length === 126 && extra.every(k => Number.isFinite(current[k]) &&
           current[k] >= 0 && current[k] <= 100) && Math.abs(current.script_detail - current.script) <= 0.050001))
        moved.set(key, old);
      continue;
    }
    if (id === 'openphysics-bench') {
      const metrics = { fullRuns: 50, runningRuns: 0, lite: 23.11, nL2: 30, nL3: 11, nL4: 4,
        quantum: 19.87, condensed: 26.67, geometry: 13.04, classical: 25.73, fluids: 15.58, atomic: 12.11 };
      const info = { run: '2026-11-16', low: 15.9, high: 26.4 };
      if (cur.boards[id].url === physics + '#leaderboard' && a && b &&
          prev.released.get(flash) === '2026-09-09' && cur.released.get(october) === '2026-10-17' &&
          isDeepStrictEqual(a.slice(4), [score, '2026-09-09', 1.84, null, metrics, info]) &&
          [metrics, { ...metrics, lean4: 32.38 }].some(m =>
            isDeepStrictEqual(b.slice(4), [score, '2026-10-17', 1.84, null, m, info]))) moved.set(key, old);
      continue;
    }
    if (!a || !b || !Number.isFinite(a[4]) || a[4] !== b[4] || !isDeepStrictEqual(a.slice(6, 9), b.slice(6, 9))) continue;
    if (score !== undefined && (a[4] !== score || !cur.released.get(b[1]) || b[5] !== cur.released.get(b[1]) ||
        (!before[0].startsWith('~') && a[5] !== prev.released.get(a[1])))) continue;
    if (id === 'agent-arena' || id === 'agent-arena-index') {
      const index = id === 'agent-arena-index', max = after[0] === october;
      const [sessions, observations, low, high, count] = index
        ? max ? [146720, undefined, 1090.2, 1100.6, 17] : [5456, undefined, 1049.6, 1094, 15]
        : max ? [168340, 7713400, -0.9412, 0.0649, 26] : [5492, 112720, -5.0139, -0.58, 24];
      const m = a[8] as Record<string, number> | undefined;
      const info = { run: agentRelease, low, high, license: 'MIT' };
      if (cur.boards[id].url !== 'https://arena.ai/leaderboard/agent' ||
          a[5] !== (max ? '2026-09-09' : '2026-04-24') || b[5] !== (max ? '2026-10-17' : '2026-08-13') ||
          !m || m.sessions !== sessions || m.observations !== observations || m.ciLow !== low || m.ciHigh !== high ||
          Object.keys(m).length !== count || !isDeepStrictEqual(a.slice(6, 8), [null, null]) ||
          !isDeepStrictEqual(a.slice(9), [{ ...info, run: max ? agentRelease : '2026-08-13' }]) ||
          !isDeepStrictEqual(b.slice(9), [info])) continue;
    } else if (id === 'medbench-opencompass-3') {
      const metrics = { medKnowledge: 80.8, medLangGen: 77.7, medComplexInfer: 79.5, medSee: 77.7, medSafetyEthics: 77.1 };
      const info = { run: '2025-08-13', open: false };
      if (cur.boards[id].url !== 'https://medbench.opencompass.org.cn/leaderboard' ||
          !isDeepStrictEqual(a.slice(4), [score, '2024-12-12', null, null, metrics, info]) ||
          !isDeepStrictEqual(b.slice(4), [score, '2024-08-13', null, null, metrics, { ...info, reportedRelease: '2024-08-13' }])) continue;
    } else if (id === 'unhinged-erp-benchmark') {
      if (cur.boards[id].url !== unhingedPage || a[4] !== 66 || a[5] !== '2026-03-11' ||
          !isDeepStrictEqual(a.slice(4), b.slice(4))) continue;
    } else if (after[0] === october) {
      if (a[5] !== '2026-09-09' || b[5] !== '2026-10-17' ||
          prev.released.get(a[1]) !== a[5] || cur.released.get(b[1]) !== b[5]) continue;
      if (id === 'deepfinance') {
        // Only this chart entry lost the launch date and changed identity together.
        if (cur.boards[id].url !== 'https://www.juliusresearch.ai/' || a[4] !== 27.3 ||
            !isDeepStrictEqual(a.slice(6), [0.13, null, { ciLow: 23.6, ciHigh: 31.3, totalTokens: 3930000 }, { run: '2026-11-05' }]) ||
            b.length !== 9) continue;
      } else if (id === 'autorlbench' || id === 'biopharma-bench') {
        const url = id === 'autorlbench' ? 'https://thinking-space.github.io/AutoRLBench/#leaderboard' : raycaster;
        if (cur.boards[id].url !== url || !isDeepStrictEqual(a.slice(6), b.slice(6))) continue;
        if (id === 'autorlbench') {
          if (!isDeepStrictEqual(a.slice(6), [null, null, { issue: 26.7, solution: 21.4 }])) continue;
        } else if (a[6] !== 0.27 || !isDeepStrictEqual(a[9], { low: 43.8, high: 52.4 })) continue;
      } else {
        const info = a[9] as Info | undefined;
        if (cur.boards[id].url !== 'https://mideind-icelandic-llm-leaderboard.static.hf.space/' ||
            info?.run !== '2026-10-19' || info.link !== 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017' ||
            !isDeepStrictEqual(a[9], b[9])) continue;
      }
    } else if (id === 'molmospaces') {
      if (cur.boards[id].url !== molmoPage || !isDeepStrictEqual(a.slice(4), b.slice(4))) continue;
    } else if (id === 'robomme-plus') {
      if (cur.boards[id].url !== 'https://robomme.github.io/leaderboard.html?benchmark=plus' ||
          a[4] !== 1.75 || a[5] !== '2026-11-15' || Object.keys(a[8] ?? {}).length !== 20 ||
          !isDeepStrictEqual(a[9], { link: 'https://arxiv.org/abs/2609.05533', open: true, params: 5.71 }) ||
          !isDeepStrictEqual(a.slice(4), b.slice(4))) continue;
    } else if (id === 'robodojo') {
      if (cur.boards[id].url !== 'https://robodojo-benchmark.com/leaderboard' || a[4] !== 76.85 ||
          a[5] !== null || Object.keys(a[8] ?? {}).length !== 15 || !isDeepStrictEqual(a[9], { submitter: 'RPent Team' }) ||
          !isDeepStrictEqual(a.slice(4), b.slice(4))) continue;
    } else if (before[0].startsWith('~') && !after[0].startsWith('~')) {
      // For a named entry the date is the run date. The matched row moves it into info.run.
      if (!cur.catalog.has(after[0])) continue;
      const info = a[9] as Info | undefined;
      if (info?.run && info.run !== a[5]) continue;
      const expected = { ...info, ...(a[5] ? { run: a[5] } : {}) };
      if (!isDeepStrictEqual(expected, b[9] ?? {})) continue;
    } else {
      if (!isDeepStrictEqual(a[9], b[9])) continue;
      if (before[0] === after[0] ? a[5] !== b[5] : after[0].startsWith('~') && b[5] != null) continue;
    }
    moved.set(key, old);
  }
}

// The legacy WebDev Arena table contains three pairs whose old keys collided.
// Require both complete observations and the same fixed capture. A duplicated
// key cannot donate its first day to the entry we separated.
function webDevMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  const id = 'webdev-arena', page = cur.boards[id];
  if (page?.url !== 'https://arena.ai/leaderboard/code/webdev' ||
      page.feed !== 'https://web.archive.org/web/20251110135151id_/https://webdev.lmarena.ai/leaderboard' ||
      !sameSource(prev.boards[id], page)) return;
  for (const [model, target, setting, score, rank, votes, companion] of [
    ['o3-mini', 'o3-mini', 'high', 1136.73, 32, 2979, 1092.17],
    ['deepseek-v3-1', 'deepseek-v3-1', 'thinking', 1360.2, 10, 1459, 1338.38],
    ['gemini-2-0-flash-feb-2025', 'gemini-2-0-flash-dec-2024', null, 980.07, 46, 14454, 1040.25],
  ] as const) {
    const old = rowKey(id, model, null, null), key = rowKey(id, target, setting, null);
    if (prev.entries.get(old) !== null || !cur.entries.get(old) || prev.entries.has(key) ||
        !cur.entries.get(key) || candidates.has(key)) continue;
    const pair = prev.webDevRows.filter(r => r[1] === model && r[2] === null && r[3] === null);
    const prior = pair.find(r => r[4] === score), retained = pair.find(r => r[4] === companion);
    if (pair.length !== 2 || !prior || !retained || prior[5] !== prev.released.get(model) ||
        !cur.webDevRows.some(r => isDeepStrictEqual(r, retained))) continue;
    const metrics = prior[8] as Record<string, number> | undefined;
    const release = cur.released.get(target);
    if (!release || metrics?.rankUB !== rank || metrics.votes !== votes) continue;
    const next = [id, target, setting, null, score, release, ...prior.slice(6)];
    if (cur.webDevRows.some(r => isDeepStrictEqual(r, next))) moved.set(key, old);
  }
}

// Arena gave each pair two labels, but the old reader discarded the qualifiers.
// Match this publication only. Both original observations must still be present,
// including their intervals, category results, vote counts and run dates.
type ArenaVariant = [setting: string | null, rating: number, votes: number, run?: string];
const arenaPairs: [subset: string, model: string, first: ArenaVariant, second: ArenaVariant][] = [
  ['image_edit', 'seedream-4-0', ['2K', 1267.06, 208399], ['fal', 1209.42, 151393]],
  ['image_edit', 'grok-imagine-image', ['Quality, 20260519', 1391.5, 37094, '2026-05-19'], [null, 1328.44, 967942]],
  ['image_edit', 'grok-imagine-image-2-0', [null, 1438.43, 33755], ['20260801', 1419.29, 220014, '2026-08-01']],
  ['text_to_image', 'qwen-image', ['Prompt Extend', 1061.65, 705394], [null, 1056.95, 84246]],
  ['text_to_image', 'seedream-4-0', ['2K', 1138.46, 12256], ['fal', 1115.74, 11694]],
  ['text_to_image', 'cosmos3-super-text2image', ['Agentic', 1164.55, 10100], [null, 1148.79, 17379]],
  ['text_to_image', 'grok-imagine-image-2-0', [null, 1317.76, 9871], ['20260801', 1288.37, 58658, '2026-08-01']],
  ['image_to_video', 'veo-3-1-audio', ['Audio', 1399.07, 25236], ['Audio, 1080p', 1388.84, 54667]],
  ['image_to_video', 'veo-3-1-fast-audio', ['Audio', 1386.38, 102442], ['Audio, 1080p', 1373.38, 55963]],
  ['image_to_video', 'grok-imagine-video', ['720p', 1407.71, 673885], ['480p', 1385.75, 19792]],
  ['text_to_video', 'veo-3-1-audio', ['Audio', 1363.88, 13772], ['Audio, 1080p', 1362.42, 25606]],
  ['text_to_video', 'veo-3-1-fast-audio', ['Audio', 1361.27, 40209], ['Audio, 1080p', 1359.54, 26448]],
];
const arenaBoards = new Set(arenaPairs.map(([subset]) => 'lmarena-' + subset.replaceAll('_', '-')));

function arenaMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  for (const [subset, model, first, second] of arenaPairs) {
    const id = 'lmarena-' + subset.replaceAll('_', '-');
    const page = cur.boards[id], old = rowKey(id, model, null, null);
    if (page?.url !== 'https://arena.ai/leaderboard' || !sameSource(prev.boards[id], page) ||
        prev.entries.get(old) !== null || (!first[0] || !second[0] ? !cur.entries.get(old) : cur.entries.has(old))) continue;
    const category = subset.endsWith('video') ? 'category overall' : 'every category';
    if (page.feed !== 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset (subset ' +
        subset + ', split latest, ' + category + ')') continue;
    const pair = prev.arenaRows.filter(r => r[0] === id && r[1] === model && r[2] === null && r[3] === null);
    if (pair.length !== 2 || !prev.catalog.has(model) || !cur.catalog.has(model)) continue;
    const verified = [first, second].every(([setting, score, votes, run = '2026-12-16']) => {
      const key = rowKey(id, model, setting, null);
      if ((setting && prev.entries.has(key)) || !cur.entries.get(key) || candidates.has(key)) return false;
      const before = pair.find(r => r[4] === score && (r[8] as { votes?: number })?.votes === votes &&
        (r[9] as Info)?.run === run);
      if (!before) return false;
      const expected = before.with(2, setting);
      return cur.arenaRows.some(r => isDeepStrictEqual(r, expected));
    });
    if (verified) for (const [setting] of [first, second]) {
      if (setting) moved.set(rowKey(id, model, setting, null), old);
    }
  }
}

// The old Speech Bench reader matched third-party Whisper repositories to
// OpenAI's filenames. The original link identifies each repository separately.
// Suppress a false new post only for an exact change back to that repository.
function speechMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>) {
  const board = 'hf-speech-bench', page = cur.boards[board];
  if (!prev.speechRows.length || !sameSource(prev.boards[board], page) ||
      page?.url !== 'https://huggingface.co/spaces/huggingface/hf-speech-bench' ||
      page.feed !== 'https://huggingface.co/api/models?filter=hf-asr-leaderboard&cardData=true&limit=1000') return;
  for (const row of cur.speechRows) {
    const repo = row[1], match = repo.match(/^([\w.-]+)\/(?:openai-)?whisper[-_](tiny|base|small|medium|large)$/);
    if (!match || match[1] === 'openai' || row[2] !== null || row[3] !== null) continue;
    const id = 'whisper-' + match[2], old = rowKey(board, id, null, null), key = rowKey(board, '~' + repo, null, null);
    const link = 'https://huggingface.co/' + repo;
    if (prev.entries.get(old) !== null || cur.entries.get(old)?.link !== 'https://huggingface.co/openai/' + id ||
        prev.entries.has(key) || !prev.released.get(id) ||
        cur.entries.get(key)?.link !== link || !Number.isFinite(row[4]) ||
        typeof row[5] !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(row[5])) continue;
    const linked = (a: BoardRow) => (a[9] as Info | undefined)?.link === link;
    const before = prev.speechRows.filter(linked);
    if (before.length !== 1 || cur.speechRows.filter(linked).length !== 1) continue;
    const expected = row.with(1, id).with(5, prev.released.get(id)).with(9, { ...row[9] as Info, run: row[5] });
    if (isDeepStrictEqual(before[0], expected)) moved.set(key, old);
  }
}

// The original board used each bare name twice. Match both rows, including all 16
// tasks and four suites, before recognizing the switch to checkpoint labels.
const gpsOld = rowKey('robomme', '~GPS-VLA', null, null);
const gpsOne = rowKey('robomme', 'gps-vla-1x', null, null);
function robotMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  const board = 'robomme';
  if (prev.boards[board]?.url !== robo || prev.boards[board].feed !== robo ||
      !sameSource(prev.boards[board], cur.boards[board])) return;
  const names = ['counting', 'BinFill', 'PickXtimes', 'SwingXtimes', 'StopCube',
    'permanence', 'VideoUnmask', 'VideoUnmaskSwap', 'ButtonUnmask', 'ButtonUnmaskSwap',
    'reference', 'PickHighlight', 'VideoRepick', 'VideoPlaceButton', 'VideoPlaceOrder',
    'imitation', 'MoveCube', 'InsertPeg', 'PatternLock', 'RouteStick'];
  function prior(label: string, score: number, params: number, values: number[]) {
    const metrics = Object.fromEntries(names.map((name, i) => [name, values[i]]));
    return [board, label, null, null, score, null, null, null, metrics, { open: true, params }];
  }
  function matches(label: string, a: unknown[], b: unknown[]) {
    const old = rowKey(board, '~' + label, null, null);
    const rows = prev.robotRows.filter(r => r[1] === label);
    return prev.entries.get(old) === null && !cur.entries.has(old) && rows.length === 2 &&
      rows.some(r => isDeepStrictEqual(r, a)) && rows.some(r => isDeepStrictEqual(r, b));
  }
  function same(key: string, next: unknown[]) {
    return !prev.entries.has(key) && !candidates.has(key) && !!cur.entries.get(key) &&
      isDeepStrictEqual(cur.annotated.get(key), next);
  }
  const gps = prior('GPS-VLA', 77.71, 3.45, [85.33, 78.67, 99.33, 94.67, 68.67, 92, 96, 88.67, 95.33, 88,
    81.67, 77.33, 81.33, 82.67, 85.33, 51.83, 83.33, 14, 60, 50]);
  const reference = prior('GPS-VLA', 85.96, 3.45, [90.17, 76.67, 100, 96.67, 87.33, 94.67, 98.67, 94, 96, 90,
    80.83, 74, 83.33, 84, 82, 78.17, 80, 53.33, 85.33, 94]);
  if (matches('GPS-VLA', gps, reference) && cur.released.get('gps-vla-1x') === '2026-12-11' &&
      !cur.entries.has(rowKey(board, 'gps-vla-2-2x', null, null)) &&
      same(gpsOne, gps.with(1, 'gps-vla-1x').with(5, '2026-12-11'))) moved.set(gpsOne, gpsOld);
  const one = prior('SimpleMemVLA', 79.83, 5.71, [87.5, 69.33, 99.33, 96, 85.33, 67.33, 98.67, 36, 95.33, 39.33,
    79.67, 93.33, 50, 85.33, 90, 84.83, 92.67, 50.67, 98, 98]);
  const two = prior('SimpleMemVLA', 87.8, 5.71, [89.5, 71.2, 98.4, 98.6, 89.8, 95.65, 99.8, 90.6, 97.4, 94.8,
    82.2, 91.6, 63, 86, 88.2, 83.85, 95, 48, 94.4, 98]);
  const first = rowKey(board, '~SimpleMemVLA (1×)', null, null);
  const second = rowKey(board, '~SimpleMemVLA (2×)', null, null);
  if (matches('SimpleMemVLA', one, two) && same(first, one.with(1, 'SimpleMemVLA (1×)')) &&
      same(second, two.with(1, 'SimpleMemVLA (2×)'))) {
    const old = rowKey(board, '~SimpleMemVLA', null, null);
    moved.set(first, old);
    moved.set(second, old);
  }
}

// IFEval labelled seven explicit effort runs as Thinking. On four GPT pairs
// the other run keeps that label. A duplicate key cannot donate a date.
function persianEffortMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  const id = 'persian-ifeval', board = cur.boards[id];
  if (board?.url !== 'https://mcinext-mizan-llm-leaderboard.hf.space/' ||
      board.feed !== 'https://huggingface.co/spaces/MCINext/mizan-llm-leaderboard/raw/main/leaderboard/boards_data/ifeval.jsonl' ||
      !sameSource(prev.boards[id], board)) return;
  for (const [model, setting, score, companion] of [
    ['muse-glimmer-1-5', 'low reasoning', 92.22, null],
    ['qwen3-5-35b-a3b', 'low reasoning', 73.13, null],
    ['~Qwen3.8-Flash-Next-AWQ-W4A16-low-reasoning', 'low reasoning', 87.22, null],
    ['gpt-oss-120b', 'low reasoning', 81.95, 88.66],
    ['gpt-oss-20b', 'low reasoning', 75.07, 85.86],
    ['gpt-5-mini', 'minimal reasoning', 85.61, 91.04],
    ['gpt-5-nano', 'minimal reasoning', 74.45, 89.72],
  ] as const) {
    const old = rowKey(id, model, 'Thinking', null), key = rowKey(id, model, setting, null);
    if (!prev.entries.has(old) || prev.entries.has(key) || !cur.entries.get(key) || candidates.has(key)) continue;
    const row = cur.annotated.get(key);
    if (!row || row[4] !== score || Object.keys(row[8] ?? {}).length !== 19) continue;
    const prior = prev.persianRows.filter(r => r[1] === row[1]);
    if (!prior.some(r => isDeepStrictEqual(r, row.with(2, 'Thinking')))) continue;
    if (companion === null) {
      if (prior.length !== 1 || cur.entries.has(old) || !prev.entries.get(old)) continue;
    } else {
      const kept = cur.annotated.get(old);
      if (prior.length !== 2 || prev.entries.get(old) !== null || !cur.entries.get(old) || kept?.[4] !== companion ||
          !prior.some(r => isDeepStrictEqual(r, kept))) continue;
    }
    moved.set(key, old);
  }
}

// Section 3.2 of arXiv:2308.02618v2 clarifies the sample behind the two
// abstract scores. Only the complete, undated pair moved to the corrected label.
function gtfsSettingMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>) {
  const id = 'gtfs-semantics';
  const journal = 'https://link.springer.com/article/10.1007/s12469-024-00354-x';
  const paper = 'https://arxiv.org/html/2308.02618v2';
  if (prev.perBoard.get(id) !== 2 || cur.perBoard.get(id) !== 2 ||
      !sameSource(prev.boards[id], { url: journal, feed: journal }) ||
      !sameSource(cur.boards[id], { url: paper + '#S3.SS2', feed: paper })) return;

  const before = 'Original multiple-choice options', after = 'Zero-shot, 975 questions including variants';
  const pair = new Map<string, string>();
  for (const [label, score] of [['GPT-3.5 Turbo (snapshot unspecified)', 59.7], ['GPT-4 (snapshot unspecified)', 73.3]] as const) {
    const old = rowKey(id, '~' + label, before, null), key = rowKey(id, '~' + label, after, null);
    if (!prev.entries.get(old) || !cur.entries.get(key) ||
        !isDeepStrictEqual(prev.annotated.get(old), [id, label, before, null, score, null, null, null]) ||
        !isDeepStrictEqual(cur.annotated.get(key), [id, label, after, null, score, null, null, null])) return;
    pair.set(key, old);
  }
  for (const [key, old] of pair) moved.set(key, old);
}

// These AlpacaEval rows kept their original Stanford sample files. Only the
// model link, its release date and the first PairRM participant changed.
function alpacaMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  const id = 'alpacaeval-2-0';
  const repo = 'https://github.com/tatsu-lab/alpaca_eval/blob/main/';
  const source = {
    url: 'https://tatsu-lab.github.io/alpaca_eval/',
    feed: 'https://raw.githubusercontent.com/tatsu-lab/alpaca_eval/main/docs/data_AlpacaEval_2/' +
      'weighted_alpaca_eval_gpt4_turbo_leaderboard.csv (length_controlled_winrate, all submission groups)',
  };
  if (!sameSource(prev.boards[id], source) || !sameSource(cur.boards[id], source)) return;
  // Previous entry, corrected entry, submission group, sample folder and published measurements.
  for (const [from, to, setting, sample, score, winRate, length] of [
    ['~Claude 3.5 Sonnet (06/20)', 'claude-3-5-sonnet', 'community', 'claude-3-5-sonnet-20240620', 52.37, 40.56, 1488],
    ['llama-3-1-70b', 'llama-3-1-70b-instruct', 'minimal', 'Meta-Llama-3.1-70B-Instruct-Turbo', 38.06, 39.127, 2044],
    ['yi-34b', 'yi-34b-chat', 'community; best-of-16', 'pairrm-Yi-34B-Chat', 28.81, 31.241, 2195],
    ['yi-34b', 'yi-34b-chat', 'verified', 'Yi-34B-Chat', 27.19, 29.66, 2123],
    ['mixtral-8x7b', 'mixtral-8x7b-instruct-v0-1', 'minimal', 'Mixtral-8x7B-Instruct-v0.1', 23.69, 18.255, 1465],
    ['~Tulu 2+DPO 70B', 'tulu-2-dpo-70b', 'community; best-of-16', 'pairrm-tulu-2-70b', 21.43, 18.639, 1607],
    ['~Tulu 2+DPO 70B', 'tulu-2-dpo-70b', 'verified', 'tulu-2-dpo-70b', 21.24, 15.983, 1418],
    ['~GPT-3.5', 'gpt-3-5-turbo-instruct', 'community', 'gpt35_turbo_instruct', 17.73, 8.4624, 1018],
    ['mistral-7b-v0-2', 'mistral-7b-instruct-v0-2', 'minimal', 'Mistral-7B-Instruct-v0.2', 17.11, 14.723, 1676],
    ['llama-2-70b', 'llama-2-chat-70b', 'verified', 'llama-2-70b-chat-hf', 14.69, 13.888, 1790],
    ['~Vicuna 13B', 'vicuna-13b-v1-1', 'verified', 'vicuna-13b', 9.2221, 5.8311, 1037],
    ['llama-2-13b', 'llama-2-chat-13b', 'verified', 'llama-2-13b-chat-hf', 8.436, 7.7023, 1513],
    ['falcon-40b', 'falcon-40b-instruct', 'verified', 'falcon-40b-instruct', 5.6075, 3.3429, 662],
    ['llama-2-7b', 'llama-2-chat-7b', 'verified', 'llama-2-7b-chat-hf', 5.3548, 4.9613, 1479],
    ['falcon-7b', '~Falcon 7B Instruct', 'verified', 'falcon-7b-instruct', 4.0369, 2.1466, 478],
  ] as const) {
    const harness = setting === 'community; best-of-16' ? 'PairRM' : null;
    const old = rowKey(id, from, setting, harness), key = rowKey(id, to, setting, harness);
    if (!prev.entries.get(old) || !cur.entries.get(key) || prev.entries.has(key) || cur.entries.has(old) ||
        candidates.has(key) || moved.has(key)) continue;
    const link = repo + 'results/' + sample + '/model_outputs.json';
    function matches(s: Snapshot, k: string, entry: string) {
      const unlisted = entry.startsWith('~');
      const release = unlisted ? null : s.released.get(entry);
      if (!unlisted && !release) return false;
      const info = harness ? { link, models: [entry, '~PairRM 0.4B'] } : setting === 'verified' ? { link, verified: true } : { link };
      return isDeepStrictEqual(s.annotated.get(k), [
        id, unlisted ? entry.slice(1) : entry, setting, harness, score, release, null, null, { winRate, length }, info,
      ]);
    }
    if (matches(prev, old, from) && matches(cur, key, to)) moved.set(key, old);
  }
}

function annotationMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>, candidates: Set<string>) {
  gtfsSettingMoves(prev, cur, moved);
  restoredLabelMoves(prev, cur, moved, candidates);
  helmetMoves(prev, cur, moved, candidates);
  alpacaMoves(prev, cur, moved, candidates);
  mistralMoves(prev, cur, moved, candidates);
  meraMoves(prev, cur, moved, candidates);
  persianEffortMoves(prev, cur, moved, candidates);
  robotMoves(prev, cur, moved, candidates);
  speechMoves(prev, cur, moved);
  webDevMoves(prev, cur, moved, candidates);
  arenaMoves(prev, cur, moved, candidates);
  correctionMoves(prev, cur, moved, candidates);
  // Reject competing labels even if one stays or the two measurements differ.
  function unique(s: Snapshot) {
    const byName = new Map<string, string | null>();
    for (const [k, r] of s.annotated) {
      const [board, entry] = k.split('\t');
      if (correctedBoards.has(board)) continue;
      let name = r[1];
      if (board === 'robomme') name = name.replace(/ \([^()]+\)$/, '');
      else if (entry.startsWith('~')) name = cur.resolve(board, name)?.id ?? entry;
      const id = board === 'robomme' ? board + '\t' + name :
        rowKey(board, name, r[2]?.replace(/ · [0-9]+\/582 cloze documents(?= · |$)/, ''), r[3]);
      byName.set(id, byName.has(id) ? null : k);
    }
    return byName;
  }
  const used = new Set(moved.values());
  const next = unique(cur);
  for (const [id, old] of unique(prev)) {
    const key = next.get(id);
    if (!old || !key || cur.entries.has(old) || prev.entries.has(key) || candidates.has(key) || used.has(old)) continue;
    const before = prev.entries.get(old), after = cur.entries.get(key);
    if (!before || !after || before.source || after.source) continue;
    const a = prev.annotated.get(old)!, b = cur.annotated.get(key)!;
    const board = a[0];
    const onPage = (s: Snapshot, page: string) => s.boards[board]?.url === page && s.boards[board]?.feed === page;
    // The old ANPI v3 page names its new canonical address. Keep coverage
    // updates across that move, but reject mixed feeds or a reverse move.
    const page = board === 'robomme' ? robo : anpi;
    const movedAnpi = board === 'anpi-v3' && onPage(cur, anpiCurrent) && (onPage(prev, anpi) || onPage(prev, anpiCurrent));
    if (!movedAnpi && !(onPage(prev, page) && onPage(cur, page))) continue;
    const source = old.split('\t')[1], target = key.split('\t')[1];
    if (board === 'robomme') {
      const credit = credits.get(b[1]);
      const metrics = Object.values(a[8] ?? {});
      if (!credit || !target.startsWith('~') || source !== target + ' (' + credit + ')' ||
          !isDeepStrictEqual(a.slice(2), b.slice(2)) || metrics.length !== 20 ||
          !metrics.every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100)) continue;
    } else {
      if (target.startsWith('~') || !cur.catalog.has(target) || a[3] !== b[3]) continue;
      if (source.startsWith('~')) {
        const prior = prev.resolve(board, a[1]), hit = cur.resolve(board, a[1]);
        if (prior === null || (prior && prior.id !== target) || prior?.setting || hit?.id !== target || hit.setting || a[5] != null) continue;
      } else if (source !== target || a[5] !== b[5]) continue;
      // ANPI publishes no per-run dates or submission IDs. Reject new identity fields.
      const simple = (r: BoardRow) => Object.keys(r[9] ?? {}).every(k => ['low', 'high', 'open'].includes(k));
      if (!simple(a) || !simple(b) || typeof before.open !== 'boolean' || before.open !== after.open) continue;
      const x = progress(a), y = progress(b);
      if (!x || !y || x.setting !== y.setting || y.n <= x.n ||
          y.h - x.h !== y.n - x.n || y.blanks - x.blanks !== 10 * (y.n - x.n)) continue;
    }
    moved.set(key, old);
  }
}

// A blend can resolve the primary label in both the row key and the participant
// list. Require the identical observation for that additional change.
function sameBlend(prev: Snapshot, cur: Snapshot, old: string, key: string) {
  const a = prev.blends.get(old), b = cur.blends.get(key);
  if (!a || !b || a[2] !== b[2] || a[3] !== b[3] || !Number.isFinite(a[4]) || a[4] !== b[4] ||
      b[5] !== (cur.released.get(b[1]) ?? a[5] ?? null) || !isDeepStrictEqual(a.slice(6, 9), b.slice(6, 9))) return false;
  const info = a[9] as Info;
  if (!info.models || (info.run && info.run !== a[5]) || (a[5] != null &&
      (typeof a[5] !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(a[5])))) return false;
  // The organizers list two models for CUET_clashing. Only Qwen gained a catalog ID.
  // Keep the other participant verbatim for this submission, including its unlisted status.
  const site = 'https://pln-fing-udelar.github.io/semeval-2026-humor-gen/';
  const cuet = old === rowKey('mwahaha', '~Qwen2.5-3B-Instruct', null, 'CUET_clashing') &&
    key === rowKey('mwahaha', 'qwen2-5-3b-instruct', null, 'CUET_clashing') &&
    sameSource(cur.boards.mwahaha, { url: site + 'results.html', feed: site + 'scores/a-en.json' }) &&
    a[4] === 871.39 && a[5] === null && b[5] === '2024-09-19' && info.submitter === 'CUET_clashing' &&
    isDeepStrictEqual(info.models, ['~Qwen2.5-3B-Instruct', '~Salamandra-2B-Instruct']);
  const models = cuet ? info.models.with(0, b[1]) : rematchedParticipants(info.models, a[1], b[1], cur.catalog);
  return !!models && isDeepStrictEqual({ ...info, models, ...(a[5] ? { run: a[5] } : {}) }, b[9]);
}

// The generic reader initially stored the v5 public LLM roster under the 1.0 ID.
// Carry only unchanged, unlisted runs to the dedicated period board. The 2024
// self-tests and the 5.0 paper's CCR scores are independent observations.
function medBenchMoves(prev: Snapshot, cur: Snapshot, moved: Map<string, string>) {
  const legacy = 'medbench-opencompass', period = legacy + '-v5-llm';
  const host = 'https://medbench.opencompass.org.cn', api = host + '/api/v1/base/evaluation/';
  if (prev.boards[period] || prev.boards[legacy]?.url !== host + '/leaderboard' ||
      prev.boards[legacy].feed !== api + 'period/list?genre=1 -> ' + api + 'list/<version>' ||
      cur.boards[period]?.url !== host + '/leaderboard' ||
      cur.boards[period].feed !== api + 'list/v5 (periodId=7, evaluationType=1, genre=1)' ||
      cur.boards[legacy]?.url !== host + '/leaderboard' ||
      cur.boards[legacy].feed !== api + 'list/v1 (periodId=1, evaluationType=2, genre=1)') return;
  for (const [old, a] of prev.medBenchRows) {
    const [id, entry] = old.split('\t');
    if (id !== legacy || !entry.startsWith('~') || a[2] !== null || a[3] !== null ||
        !prev.entries.get(old) || cur.entries.has(old)) continue;
    const key = rowKey(period, entry, null, null);
    const b = cur.medBenchRows.get(key);
    if (!b || !cur.entries.get(key) || prev.entries.has(key) ||
        !isDeepStrictEqual(a.slice(1, 8), b.slice(1, 8)) || typeof a[5] !== 'string') continue;
    const before = a[8] as Record<string, number> | undefined;
    const after = b[8] as Record<string, number> | undefined;
    const info = b[9] as Info | undefined;
    if (!before || !after || !info || info.run !== a[5] || Object.keys(before).length !== 5 ||
        !['medKnowledge', 'medLangGen', 'medComplexInfer', 'medSee', 'medSafetyEthics']
          .every(k => Number.isFinite(before[k]) && before[k] === after[k])) continue;
    const { run, reportedRelease, ...rest } = info;
    if (!isDeepStrictEqual(a[9], rest)) continue;
    moved.set(key, old);
  }
}

// Qwen acquired a catalog link at the same time we pinned the unchanged
// L-CiteEval article. Allow only the reviewed revision and its original table.
function sameCitationResult(prev: Snapshot, cur: Snapshot, old: string, key: string) {
  const id = 'l-citeeval', model = 'qwen2-5-3b-instruct';
  const setting = 'One-shot, 128K with YaRN from 32K context window';
  const url = 'https://arxiv.org/abs/2410.02115', feed = 'https://arxiv.org/html/2410.02115';
  if (old !== rowKey(id, '~Qwen2.5-3B-Instruct', setting, null) || key !== rowKey(id, model, setting, null) ||
      !sameSource(prev.boards[id], { url, feed }) || !sameSource(cur.boards[id], { url: url + 'v2', feed: feed + 'v2' })) return false;
  const row = prev.annotated.get(old), next = cur.annotated.get(key);
  const released = cur.released.get(model);
  if (!row || !next || row[4] !== 7.85 || row[5] !== null || !row[8] || released !== '2024-09-19' ||
      !isDeepStrictEqual(row[9], { link: feed + '#S4.T3', open: true, params: 3 })) return false;
  return isDeepStrictEqual(next, row.with(1, model).with(5, released).with(9, { link: feed + 'v2#S4.T3', open: true, params: 3 }));
}

/** A score can change on a rolling leaderboard. Use the source, run and model identity, never the score. */
function rematches(prev: Snapshot, cur: Snapshot) {
  const moved = new Map<string, string>();
  const candidates = new Set<string>();
  for (const [old, before] of prev.entries) {
    if (cur.entries.has(old)) continue;
    const [board, entry, setting, harness] = old.split('\t');
    if (!entry.startsWith('~')) continue;
    const name = entry.slice(1);
    const hit = cur.resolve(board, name);
    const prior = prev.resolve(board, name);
    if (prior === null || (prior && prior.id !== hit?.id)) continue;
    if (!hit || (hit.setting && setting && hit.setting !== setting)) continue;
    const key = rowKey(board, hit.id, setting || hit.setting, harness);
    const after = cur.entries.get(key);
    if (!after || prev.entries.has(key)) continue;
    if (candidates.has(key)) {
      moved.delete(key); // two old names could both account for this row
      continue;
    }
    candidates.add(key);
    const a = prev.boards[board], b = cur.boards[board];
    if (board === 'l-citeeval' && before && sameCitationResult(prev, cur, old, key)) {
      moved.set(key, old);
      continue;
    }
    if (!before || !sameSource(a, b) || before.source !== after.source) continue;
    if (before.source && !sameSource(a.sources?.[before.source], b.sources?.[before.source])) continue;
    if ((before.run ?? null) !== (after.run ?? null) || before.reportedRelease !== after.reportedRelease || before.link !== after.link ||
        before.submitter !== after.submitter || before.agentOrg !== after.agentOrg) continue;
    if (before.models?.includes(entry)) {
      if (hit.setting || prior?.setting || !sameBlend(prev, cur, old, key)) continue;
    } else if (!isDeepStrictEqual(before.models, after.models)) continue;
    moved.set(key, old);
  }
  annotationMoves(prev, cur, moved, candidates);
  medBenchMoves(prev, cur, moved);
  return moved;
}

const xtd = 'cross-lingual-test-dataset';
// During the XTD-10 refresh, a math subscript became part of each model name.
// Check both directions for historical replays. The older reader rounded the mean.
function sameXtdTable(prev: Snapshot, cur: Snapshot): boolean {
  const feed = 'https://arxiv.org/html/2012.05107', page = 'https://arxiv.org/abs/2012.05107';
  const [flat, split] = prev.entries.has(rowKey(xtd, '~LASER_{M3L}', null, null)) ? [prev, cur] : [cur, prev];
  if (flat.boards[xtd]?.feed !== feed || flat.boards[xtd].url !== page ||
      split.boards[xtd]?.feed !== feed || ![feed, page].includes(split.boards[xtd].url ?? '') ||
      flat.perBoard.get(xtd) !== 4 || split.perBoard.get(xtd) !== 4) return false;
  const languages = ['en', 'de', 'fr', 'it', 'es', 'ru', 'ja', 'zh', 'pl', 'tr', 'ko'];
  for (const model of ['LASER', 'mUSE']) for (const setting of ['M3L', 'PATR']) {
    const raw = rowKey(xtd, '~' + model + '_{' + setting + '}', null, null);
    const key = rowKey(xtd, model === 'LASER' ? 'laser' : '~mUSE', setting, null);
    const a = flat.xtdRows.get(raw), b = split.xtdRows.get(key);
    if (!a || !b || !flat.entries.get(raw) || !split.entries.get(key) || a[5] !== null ||
        b[5] !== (model === 'LASER' ? split.released.get('laser') : null) ||
        !isDeepStrictEqual(a.slice(6), b.slice(6))) return false;
    const metrics = a[8] as Record<string, number> | undefined;
    if (!metrics || Object.keys(metrics).length !== languages.length ||
        !languages.every(lang => Number.isFinite(metrics[lang]) && metrics[lang] >= 0 && metrics[lang] <= 1)) return false;
    const mean = languages.reduce((sum, lang) => sum + metrics[lang], 0) / languages.length;
    if (a[4] !== Number(mean.toPrecision(15)) || (b[4] !== a[4] && b[4] !== Number(mean.toFixed(4)))) return false;
  }
  return true;
}

// These four results were already in the authors' November 2023 table.
// https://github.com/wietsedv/dumbench/blob/9c37a7d3ab00bf4c60707eb0f1a4d76917989bb6/src/table.json
// Limit this to the change from the paper to that feed. Later posts and returns count as usual.
const dutch = 'dutch-model-benchmark';
const dutchArchive = new Map([
  [rowKey(dutch, '~RobBERT 2023 base', null, null), 4.5],
  [rowKey(dutch, '~RobBERT 2023 large', null, null), 18.6],
  [rowKey(dutch, '~Tik-to-Tok base', null, null), 5.7],
  [rowKey(dutch, '~Tik-to-Tok large', null, null), 12.3],
]);
function oldDutchResult(prev: Snapshot, cur: Snapshot, key: string) {
  if (!dutchArchive.has(key) || !cur.entries.get(key) ||
      prev.boards[dutch]?.feed !== 'https://aclanthology.org/2023.emnlp-main.447.pdf' ||
      cur.boards[dutch]?.feed !== 'https://raw.githubusercontent.com/wietsedv/dumbench/main/src/table.json') return false;
  const row = cur.annotated.get(key);
  return row && row[4] === dutchArchive.get(key) && row[5] == null && row[9] == null;
}

// The December 17 reader groups three CAP task files into one policy. There
// is no unique earlier key for the combined entry, so never copy a task's date.
const capKey = rowKey('molmospaces', '~CAP', 'VLM Gemini-ER', null);
function regroupedCAP(prev: Snapshot, cur: Snapshot): boolean {
  const board = cur.boards.molmospaces;
  if (board?.url !== molmoPage || board.feed !== molmoFeed || !sameSource(prev.boards.molmospaces, board) ||
      !cur.entries.get(capKey)) return false;
  const row = cur.annotated.get(capKey);
  const info = { submitter: 'NYU & Berkeley', link: 'https://cap-policy.github.io/', open: true };
  const run = ['2026-02-20', null, null];
  if (!row || !isDeepStrictEqual(row.slice(4), [45.28, ...run,
      { ms_pick: 55.4, ms_open: 41.9, ms_close: 83.83, taskTypesReported: 3 }, info])) return false;
  for (const [task, rate, score] of [['pick', 55.4, 13.85], ['open', 41.9, 10.48], ['close', 83.83, 20.96]] as const) {
    const old = rowKey('molmospaces', '~CAP<sub>' + task + '</sub> + Gemini-ER', null, null);
    const prior = prev.annotated.get(old);
    if (!prior || !prev.entries.get(old) || cur.entries.has(old) ||
        !isDeepStrictEqual(prior.slice(4), [score, ...run, { ['ms_' + task]: rate, taskTypesReported: 1 }, info])) return false;
  }
  return true;
}

// The earlier reader stopped at rank 100. Compare the full mixed standings
// in https://benchmarks.duellab.org/releases/gb2-20261217-3982e6a67423/
// and https://benchmarks.duellab.org/releases/gb2-20261222-3d6325cf1063/.
// Only these 29 settings were new when the other 237 came into view.
function duelLabAdditions(prev: Snapshot, cur: Snapshot): Set<string> | undefined {
  const id = 'duellab-gamebench-2', url = 'https://benchmarks.duellab.org/';
  if (prev.perBoard.get(id) !== 127 || cur.perBoard.get(id) !== 393 ||
      cur.boards[id]?.feed !== url || cur.boards[id].url !== url || !sameSource(prev.boards[id], cur.boards[id])) return;
  const additions = new Set<string>();
  for (const [model, slug, levels] of [
    ['claude-opus-5-6', 'claude-opus-5-6', 'Low Medium XHigh'],
    ['claude-sonnet-5-6', 'claude-sonnet-5-6', 'Low Medium XHigh'],
    ['deepseek-v4-1-flash-1214', 'deepseek-deepseek-v4-1-flash-1214', 'High Max None'],
    ['gemini-helium', 'gemini-helium', 'Medium Minimal XHigh'],
    ['mistral-5-flash', 'mistralai-mistral-5-flash', 'High Low Max'],
    ['mistral-5-nano', 'mistralai-mistral-5-nano', 'High Low Max'],
    ['muse-ember-1-1', 'meta-muse-ember-1-1', 'Medium Minimal XHigh'],
    ['muse-glimmer-1-5', 'meta-muse-glimmer-1-5', 'Low Medium XHigh'],
    ['~INTELLECT-4', 'prime-intellect-intellect-4', 'High Low Max'],
    ['~Nex-IC', 'nex-agi-nex-ic', 'Enabled None'],
  ]) {
    for (const level of levels.split(' ')) {
      const key = rowKey(id, model, 'ranked; ' + level, null);
      if (prev.entries.has(key) || cur.entries.get(key)?.link !== url + 'model-' + slug) return;
      additions.add(key);
    }
  }
  return additions;
}

// Axis Spatial expanded the same SAREval table from nine entries to seventeen.
// Require the original configurations and all eight arrivals before dating the expansion.
function sarevalExpansion(prev: Snapshot, cur: Snapshot, added: string[]) {
  const id = 'sareval-axis-spatial', url = 'https://www.axisspatial.com/arena/evaluations/sareval';
  if (cur.boards[id]?.url !== url || cur.boards[id].feed !== url || !sameSource(prev.boards[id], cur.boards[id]) ||
      prev.perBoard.get(id) !== 9 || cur.perBoard.get(id) !== 17 || added.length !== 8) return false;
  const key = (model: string, setting: string) => rowKey(id, model, setting, null);
  const prior = [
    ...['low', 'medium', 'high', 'xhigh'].map(level => key('gemini-4-hydrogen', level)),
    ...['nemotron-3-nano-omni-30b-a3b', 'nemotron-3-5-super-vl', 'step-5-preview'].map(model => key(model, 'Reasoning')),
    key('minimax-m3-1-flash', 'max'), key('inkling-2-small', 'high'),
  ];
  const arrivals = ['claude-opus-5-5', 'claude-sonnet-5-5', 'mistral-large-4', 'claude-haiku-5-5',
    'gemini-4-neon', 'claude-opus-5-6', 'claude-sonnet-5-6'].map(model => key(model, 'high'));
  arrivals.push(key('kimi-k3-1-pro', 'max'));
  return prior.every(k => prev.entries.get(k) && cur.entries.get(k)) &&
    arrivals.every(k => added.includes(k) && cur.entries.get(k));
}

// Procurement Lab added six models to a nine-model table in one release.
// Require the same nine original keys and the six new keys on the same feed.
function procurementExpansion(prev: Snapshot, cur: Snapshot, added: string[]) {
  const id = 'procurement-bench-v1', url = 'https://procurementlab.org/en/models/';
  if (cur.boards[id]?.url !== url || cur.boards[id].feed !== url + ' (public HTML tables)' ||
      !sameSource(prev.boards[id], cur.boards[id]) || prev.perBoard.get(id) !== 9 ||
      cur.perBoard.get(id) !== 15 || added.length !== 6) return false;
  const key = (model: string) => rowKey(id, model, null, null);
  return ['gemini-3-8-flash', 'claude-opus-5-5', 'gpt-6-luna', 'claude-sonnet-5-5', 'mistral-large-4',
    'claude-haiku-5-5', 'claude-fable-5-2', 'gemini-4-hydrogen', 'gpt-6-2-sol']
    .every(model => prev.entries.get(key(model)) && cur.entries.get(key(model))) &&
    ['gpt-6-3-astra', 'mistral-5-flash', 'mistral-5-nano', 'gemini-helium', 'claude-opus-5-6', 'claude-sonnet-5-6']
      .every(model => added.includes(key(model)) && cur.entries.get(key(model)));
}

// These Kaggle boards changed the task version or denominator under benchmark
// version 1. The dated tables retain the previous protocol. Only the complete
// transition to the reviewed settings is a new set of posts, not a parser rename.
function revisedKagglePosts(prev: Snapshot, cur: Snapshot, id: string, added: string[]) {
  const target = id === 'efm-formal-math-v0-1'
    ? { path: 'michaelspletstoser/efm-formal-math-v0-1', setting: 'Five-tier task v4', before: 9, after: 17, since: '2026-12-16' }
    : id === 'silent-failure-v2'
      ? { path: 'mohammedchakir/silent-failure-benchmark-v2', setting: '18 checks', before: 10, after: 10, since: '2026-12-17' }
      : undefined;
  if (!target) return false;
  const url = 'https://www.kaggle.com/benchmarks/' + target.path;
  const api = 'https://www.kaggle.com/api/v1/benchmarks/' + target.path;
  if (prev.boards[id]?.url !== url || cur.boards[id]?.url !== url ||
      prev.boards[id].feed !== api + '/leaderboard' || cur.boards[id].feed !== api + '/versions/1/leaderboard' ||
      prev.perBoard.get(id) !== target.before || cur.perBoard.get(id) !== target.after || added.length !== target.after) return false;
  let earlier = 0;
  for (const key of added) {
    const [, model, setting, harness] = key.split('\t');
    const run = cur.entries.get(key)?.run;
    if (model.startsWith('~') || setting !== target.setting || harness || !run || run < target.since) return false;
    const old = prev.entries.get(rowKey(id, model, null, null));
    if (old?.run && old.run < target.since) earlier++;
  }
  return earlier === target.before;
}

// Only the complete, additive December 2026 transition qualifies.
function wildlifeExpansion(prev: Snapshot, cur: Snapshot, added: string[]) {
  if (cur.boards[wildlife]?.url !== 'https://wildlifebench.org/wildlife-knowledge/' ||
      cur.boards[wildlife].feed !== wildlifeFeed || !sameSource(prev.boards[wildlife], cur.boards[wildlife]) ||
      prev.perBoard.get(wildlife) !== 7 || cur.perBoard.get(wildlife) !== 21 || added.length !== 14) return false;
  const annotated = !cur.entries.has(rowKey(wildlife, wildlifeOriginals[0][0], wildlifeSetting, null));
  for (const [model, effort, score] of wildlifeOriginals) {
    const old = rowKey(wildlife, model, wildlifeSetting, null);
    const key = annotated ? rowKey(wildlife, model, wildlifeSetting + '; OpenRouter; reasoning ' + effort, null) : old;
    const a = prev.annotated.get(old), b = cur.annotated.get(key);
    if (!prev.entries.get(old) || !cur.entries.get(key) || !a || !b || a[4] !== score || !isDeepStrictEqual(a.slice(4), b.slice(4))) return false;
  }
  return wildlifeAdditions.every(([model, effort, score]) => {
    const key = rowKey(wildlife, model, annotated ? wildlifeSetting + '; Kaggle; reasoning ' + effort : wildlifeSetting, null);
    return added.includes(key) && cur.entries.get(key) && cur.annotated.get(key)?.[4] === score;
  });
}

// The December 22 publications replaced a single Next.js release with a
// two-release comparison and revised all nine SLE scores. Their earlier
// results remain in dated tables. Only these complete transitions qualify.
function decemberRevision(prev: Snapshot, cur: Snapshot, id: string, added: string[]) {
  if (added.length !== 9 || cur.perBoard.get(id) !== 9 || !sameSource(prev.boards[id], cur.boards[id])) return false;
  const { url, feed } = cur.boards[id];
  const accepted = (k: string) => added.includes(k) && !!cur.entries.get(k);
  if (id === 'nextjs-full-app-evals' && url === 'https://nextjs.org/evals' && feed === url + '.md' &&
      prev.perBoard.get(id) === 13) {
    const common = [
      ['claude-fable-5-2', 'Claude Code'], ['claude-haiku-5-5', 'Claude Code'],
      ['gpt-6-3-astra', 'Codex'], ['gpt-6-2-sol', 'Codex'], ['gpt-6-luna', 'Codex'],
      ['gemini-4-neon', 'Pi'], ['deepseek-v4-1-flash', 'Pi'],
    ];
    const old = [...common, ['claude-opus-5-5', 'Claude Code'], ['claude-sonnet-5-5', 'Claude Code'],
      ['gpt-6-2-astra', 'Codex'], ['grok-4-7', 'Pi'], ['kimi-k3', 'Pi'], ['glm-5-3-flash', 'Pi']];
    const current = [...common, ['claude-opus-5-6', 'Claude Code'], ['claude-sonnet-5-6', 'Claude Code']];
    return old.every(([model, h]) => prev.entries.get(rowKey(id, model, 'Next.js 16.5.1', h))) &&
      current.every(([model, h]) => accepted(rowKey(id, model, 'Next.js 16.5.1 and 16.5.3', h)));
  }
  if (id === 'sciences-last-exam' && url === 'https://sciences-last-exam.org/leaderboard' &&
      feed === url + ' (current assets/data.*.js, leaderboard.results.all)' && prev.perBoard.get(id) === 9) {
    return ['gpt-6-1-sol', 'claude-opus-5', 'gemini-4-argon', 'deepseek-v4-1-flash', 'qwen-3-8-max',
      'glm-5-3-flash', 'kimi-k3-1-pro', 'minimax-m3', 'mimo-v2-6-pro'].every(model => {
      const effort = ['gemini-4-argon', 'qwen-3-8-max'].includes(model) ? 'default' : 'high';
      const agent = ['gemini-4-argon', 'gpt-6-1-sol'].includes(model) ? 'Codex' : 'Claude Code';
      const harness = agent + '; DiscoveryRSI for Hypothesis Discovery';
      return prev.entries.get(rowKey(id, model, effort, harness)) &&
        accepted(rowKey(id, model, effort + ' · Dec 22 revision', harness));
    });
  }
  return false;
}

/**
 * The rows new in `cur` against `prev`, as posts we can date: on a board we already read, for a model already in the
 * catalog, and not part of a board-wide change of keys. Also returns the boards read for the first time.
 */
export function newPosts(prev: Snapshot, cur: Snapshot, known: Pick<Set<string>, 'has'>, moved = rematches(prev, cur)) {
  const boards = Object.keys(cur.boards).filter((b) => !Object.hasOwn(prev.boards, b));
  const byBoard = new Map<string, string[]>();
  const duelLab = duelLabAdditions(prev, cur);
  for (const k of cur.entries.keys()) {
    if (prev.entries.has(k) || known.has(k) || moved.has(k)) continue;
    if (k === capKey && regroupedCAP(prev, cur)) continue;
    if (oldDutchResult(prev, cur, k)) continue;
    const [b, entry] = k.split('\t');
    if (b === 'duellab-gamebench-2' && duelLab && !duelLab.has(k)) continue;
    if (b === xtd && sameXtdTable(prev, cur)) continue;
    if (!Object.hasOwn(prev.boards, b)) continue;
    // Kaggle masks withdrawn identities on the closed Feedback Prize board.
    // A deletion marker supplies neither a new submission nor a reliable team match.
    if (b === 'feedback-prize-english-language-learning' && /^~\[Deleted\] [0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(entry) &&
        cur.boards[b]?.feed === 'https://www.kaggle.com/api/i/competitions.LeaderboardService/GetLeaderboard') continue;
    if (!entry.startsWith('~') && !prev.catalog.has(entry)) continue;
    (byBoard.get(b) ?? byBoard.set(b, []).get(b)!).push(k);
  }
  const rows: string[] = [];
  const mass: string[] = [];
  for (const [b, ks] of byBoard) {
    const before = prev.perBoard.get(b) ?? 0;
    if (ks.length >= MASS && ks.length > before / 2 &&
        !(b === 'sareval-axis-spatial' && sarevalExpansion(prev, cur, ks)) &&
        !(b === wildlife && wildlifeExpansion(prev, cur, ks)) &&
        !(b === 'procurement-bench-v1' && procurementExpansion(prev, cur, ks)) &&
        !revisedKagglePosts(prev, cur, b, ks) && !decemberRevision(prev, cur, b, ks)) mass.push(`${b} (${ks.length} of ${before})`);
    else rows.push(...ks);
  }
  return { rows, boards, mass };
}

function write(ledger: Ledger) {
  ledger.rows.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]) || (a[2] ?? '').localeCompare(b[2] ?? '') || (a[3] ?? '').localeCompare(b[3] ?? ''));
  const boards = Object.fromEntries(Object.entries(ledger.boards).sort(([a], [b]) => a.localeCompare(b)));
  const lines = ledger.rows.map((r) => `    ${JSON.stringify(r)}`).join(',\n');
  writeFileSync(
    OUT,
    `{\n  "about": ${JSON.stringify(ledger.about)},\n  "since": ${JSON.stringify(ledger.since)},\n  "updated": ${JSON.stringify(ledger.updated)},\n  "boards": ${JSON.stringify(boards)},\n  "columns": ${JSON.stringify(ledger.columns)},\n  "rows": [\n${lines}\n  ]\n}\n`,
  );
}

/** Live sync and --backfill use the same before/after comparison. Keep the old key for returning entries. */
export function updateLedger(ledger: Ledger, prev: Snapshot, cur: Snapshot, day: string, parentRows?: Snapshot['annotated']) {
  const known = new Map(ledger.rows.map(r => [rowKey(r[0], r[1], r[2], r[3]), r]));
  const moved = rematches(prev, cur);
  // Git log can interleave another branch between a commit and its child.
  // Never stamp a reversed annotation if the child's rows equal its actual parent's.
  const unchanged = new Set<string>();
  if (parentRows?.size && isDeepStrictEqual(parentRows, cur.annotated)) {
    const reverse = new Map<string, string>();
    annotationMoves(cur, prev, reverse, new Set());
    for (const original of reverse.values()) unchanged.add(original);
  }
  const found = newPosts(prev, cur, { has: k => known.has(k) || unchanged.has(k) }, moved);
  if (day <= ledger.since) return found;
  const add = (k: string, first: string) => {
    const [b, entry, setting, harness] = k.split('\t');
    ledger.rows.push([b, entry, setting || null, harness || null, first]);
  };
  for (const [key, old] of moved) {
    const first = known.get(old)?.[4];
    // Both GPS-VLA checkpoints first appeared together in 3d2fc439 on December 16.
    // Only that audited pair has a documented common date for a duplicate key.
    if (prev.entries.get(old) === null &&
        !(old === gpsOld && key === gpsOne && first === '2026-12-16')) continue;
    const dest = known.get(key);
    if (!first || (dest && dest[4] <= first)) continue;
    if (dest) dest[4] = first;
    else add(key, first);
    ledger.updated = day;
  }
  for (const b of found.boards) ledger.boards[b] ??= day;
  for (const k of found.rows) add(k, day);
  if (found.rows.length || found.boards.length) ledger.updated = day;
  return found;
}

const readCommitted = (rev: string, path: string) => JSON.parse(git('show', `${rev}:${path}`));
const aliasesFile = 'data/board-aliases.json';
function committedSnapshot(rev: string) {
  // The earliest score revisions predate the board aliases.
  const aliases = git('ls-tree', '--name-only', rev, '--', aliasesFile).trim() ? readCommitted(rev, aliasesFile).boards : {};
  return snapshot(readScoresAt(rev, git) as unknown as Scores, readCommitted(rev, 'data/models.json'), aliases);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dry = process.argv.includes('--dry');
  const aliases = dataPath('board-aliases.json');
  const working = snapshot(readScores() as unknown as Scores, readJson(dataPath('models.json')),
    existsSync(aliases) ? readJson<{ boards: BoardAliases }>(aliases).boards : {});
  let ledger: Ledger;
  let head: Snapshot | null = null;
  try {
    head = committedSnapshot('HEAD');
  } catch {
    console.log('No committed scores file to compare with: nothing to stamp.');
  }

  if (process.argv.includes('--backfill') || !existsSync(OUT)) {
    // oldest first: each version against the one before it, dated by its commit
    const commits = git('log', '--reverse', '--format=%H %cd %P', '--date=short', '--', STORE_FILE, ROWS_DIR)
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((l) => ({ sha: l.split(' ')[0], date: l.split(' ')[1], parent: l.split(' ')[2] }));
    if (!commits.length) throw new Error(`${STORE_FILE} has no git history`);
    ledger = { about: ABOUT, since: commits[0].date, updated: commits[0].date, boards: {}, columns: ['benchmark', 'entry', 'setting', 'harness', 'first'], rows: [] };
    let prev = committedSnapshot(commits[0].sha);
    let earlier: Snapshot['annotated'] | undefined;
    for (const [i, c] of commits.slice(1).entries()) {
      const cur = committedSnapshot(c.sha);
      const found = updateLedger(ledger, prev, cur, c.date, c.parent === commits[i - 1]?.sha ? earlier : undefined);
      earlier = prev.annotated;
      console.log(`  ${c.date} ${c.sha.slice(0, 7)}: ${found.rows.length} new posts, ${found.boards.length} new boards${found.mass.length ? `, skipped board-wide changes: ${found.mass.slice(0, 6).join(', ')}${found.mass.length > 6 ? ' ...' : ''}` : ''}`);
      ledger.updated = c.date;
      prev = cur;
    }
  } else {
    ledger = JSON.parse(readFileSync(OUT, 'utf8')) as Ledger;
  }

  // the working copy against the last commit: what today's sync added
  if (head) {
    const day = today();
    const found = updateLedger(ledger, head, working, day);
    console.log(`  ${day} working copy: ${found.rows.length} new posts, ${found.boards.length} new boards${found.mass.length ? `, skipped board-wide changes: ${found.mass.join(', ')}` : ''}`);
  }
  if (dry) console.log(`Would write ${ledger.rows.length} rows and ${Object.keys(ledger.boards).length} boards.`);
  else {
    write(ledger);
    console.log(`Wrote ${ledger.rows.length} first-seen rows and ${Object.keys(ledger.boards).length} boards read since ${ledger.since}.`);
  }
}
