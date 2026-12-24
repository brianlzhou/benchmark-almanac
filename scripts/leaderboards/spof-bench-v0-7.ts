// UAIRI publishes Core Base-64 and a separate full-context ablation. Only the
// interactive track has the matched check budget and this ranking.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const site = 'https://spof-bench.uairi.org';
const raw = 'https://huggingface.co/datasets/UAIRI/SPOF-Bench/raw/main/';
const feed = raw + 'data/leaderboard.jsonl';
const card = raw + 'README.md';
const pack = 'bbfaae6ae5823061fce68b4a6fc10dc7e08c71a305e92c1c919ece2cba7f1b07';
const llm = 'Tool-Calling LLM Agent (B=4/5)';
const decision = 'System-1 Decision Model (Interactive B=4/5)';

// Full labels include the model variant and any reported effort. A decision
// model or a quantized checkpoint must not fall through to a similar name.
const reviewed: [key: string, label: string, id: string | null][] = [
  ['gemini-4-neon', 'Gemini 4 Neon (Med)', 'gemini-4-neon'],
  ['claude-opus-5.5', 'Claude Opus 5.5 (Med)', 'claude-opus-5-5'],
  ['qwen4-max', 'Qwen4-Max', 'qwen4-max'],
  ['pplx-decider-v1.2-dm', 'Perplexity Decider V1.2', 'pplx-decider-v1-2'],
  ['clef-2-dm', 'Clef 2', 'clef-2'],
  ['deepseek-v4.1-flash-isoquant', 'DeepSeek-V4.1-Flash-1017 (isoquant)', 'deepseek-v4-1-flash-1017'],
  ['meta-muse-ember-1.1', 'Meta Muse Ember 1.1', 'muse-ember-1-1'],
  ['deepseek-v4.1-flash-1214', 'DeepSeek-V4.1-Flash-1214', 'deepseek-v4-1-flash-1214'],
  ['gpt-6.3-astra', 'GPT-6.3-Astra (Med)', 'gpt-6-3-astra'],
  ['drex-max-v2-dm', 'Drex Max V2', 'drex-max-v2'],
  ['glm-5.4', 'GLM-5.4 (high)', 'glm-5-4'],
  ['drex-max-finance-dm', 'Drex Max Finance', null],
  ['liquid-d1.3-ultra-dm', 'Liquid d1.3-ultra', 'd1-3-ultra'],
  ['gemini-decision-2-dm', 'Gemini Decision 2', 'gemini-decision-2'],
  ['qwen4-35b-a3b', 'Qwen4-35B-A3B', 'qwen4-35b-a3b'],
  ['clef-flash-dm', 'Clef Flash', null],
  ['qwen-max', 'Qwen-Max (non-R)', null],
  ['nemotron-3-ultra-550b-a55b', 'Nemotron 3 Ultra (550B-A55B)', 'nemotron-3-ultra'],
  ['gemini-decision-1-dm', 'Gemini Decision 1', 'gemini-decision-1'],
  ['jev-1.14.0-dm', 'Jev-1.14.0', 'jev-1-14-0'],
  ['jev-1.13.0-dm', 'Jev-1.13.0', null],
  ['ms-decision-1.1-dm', 'Microsoft-Decision-1.1', 'microsoft-decision-1-1'],
  ['gpt-6-luna-decisions-dm', 'GPT-6 Luna Decisions', null],
];
const aliases = Object.fromEntries(reviewed.flatMap(([, label, id]) => id ? [[label, id]] : []));
const roster = new Map(reviewed.map(([key, label]) => [key, label]));

// Compare parsed fields, independent of JSON spacing, field order and file order.
// This feed does not identify the pack on each row. A new roster or a corrected
// measurement needs review against the matching v0.7 release before replacing it.
const reviewedFeed = '14f7f6522bca50799fe02ce610c38b33f91f73504aa06505a0e39d60d2ae54cc';

function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('Review SPOF-Bench v0.7: ' + what);
}

function primaryTable(markdown: string) {
  const text = markdown.replaceAll('\r\n', '\n');
  const header = text.match(/^---\n([\s\S]+?)\n---\n/)?.[1] ?? '';
  check(/^license: mit$/m.test(header) && /^pretty_name: SPOF-Bench v0\.7$/m.test(header) &&
    /^# SPOF-Bench v0\.7$/m.test(text), 'license or edition');
  check(/^- config_name: leaderboard\n  default: true\n  data_files:\n  - split: test\n    path: data\/leaderboard\.jsonl$/m.test(header),
    'leaderboard split');
  const packs = text.split('\n').filter(line => line.startsWith('| **Core v0.7.0** |'));
  check(packs.length === 1 && packs[0].includes('`core_v07` (`base`=64, `stress_all`=200)') &&
    packs[0].endsWith('| `' + pack + '` |'), 'frozen Core pack');
  const sections = text.split(/^## Core Base-64 Leaderboard \(23 Verified Models · Matched B=4\/5 Budget\)$/m);
  check(sections.length === 2, 'Core Base-64 track or roster');
  const section = sections[1].split(/^## /m)[0];
  check(section.includes('11 tool-calling LLMs and 12 System-1 decision models in interactive mode') &&
    section.includes('32 1-Hop + 32 2-Hop, including 4 exploratory Cold Takeover games') &&
    section.includes('pass deterministic `0.0000` offline replay verification'), 'protocol, games or replay');
  const lines = section.split('\n').filter(line => line.startsWith('|'));
  check(lines.length === reviewed.length + 2 &&
    lines[0] === '| # | Model | Track | Net Gain (`ΔV ± SE`) | Backup Selectivity | Loss-Cut Recall | 1-Hop | 2-Hop | Cold (`n=4`) | Run Cost |',
    'table columns or row count');
  return lines.slice(2).map(line => line.split('|').slice(1, -1).map(s => s.trim().replaceAll('`', '')));
}

function readLine(line: string, index: number): Record<string, unknown> {
  let row;
  try { row = JSON.parse(line); } catch { throw new Error('Review SPOF-Bench v0.7: invalid JSON at line ' + (index + 1)); }
  // All fields are scalar. Reject duplicate keys even when JSON.parse retains the reviewed value.
  check(row && typeof row === 'object' && !Array.isArray(row) &&
    line.match(/"(?:[^"\\]|\\.)*"\s*:/g)?.length === Object.keys(row).length, 'duplicate fields or malformed row');
  return row;
}

export function spofRows(jsonl: string, readme: string): LeaderboardRow[] {
  const summary = primaryTable(readme);
  const runs = jsonl.trim().split(/\r?\n/).map(readLine);
  check(runs.length === reviewed.length, 'roster size');
  check(runs.every(r => Number.isInteger(r.rank)), 'rank');
  runs.sort((a, b) => Number(a.rank) - Number(b.rank));
  const seen = new Set<string>();
  const rows = runs.map((r, i): LeaderboardRow => {
    const { key, model, protocol, rank, report_url: link, run_cost_usd: cost, run_cost_display: display } = r;
    check(typeof key === 'string' && typeof model === 'string' && roster.get(key) === model &&
      !seen.has(key) && rank === i + 1, 'identity or rank ' + (i + 1));
    seen.add(key);
    const dm = key.endsWith('-dm');
    check(r.is_decision_model === dm && typeof protocol === 'string' && protocol === (dm ? decision : llm) && r.n_items === 64 &&
      r.replay_diff === 0, 'interactive protocol or replay for ' + model);
    check(typeof link === 'string' && link === site + '/models/' + key && r.json_url === site + '/data/models/' + key + '.json' &&
      r.submission_file === 'results/submissions/' + key.replace(/-dm$/, '') + '.submission.json', 'source for ' + model);
    const num = (field: string) => {
      const x = r[field];
      check(typeof x === 'number' && Number.isFinite(x), field + ' for ' + model);
      return x;
    };
    const score = num('base_delta_v');
    const metrics: Record<string, number> = {
      stderr: num('base_se'), backupSelectivity: num('backup_selectivity_pp'),
      oneHop: num('d2_delta_v'), twoHop: num('d3_delta_v'), coldTakeover: num('cold_takeover_delta_v'),
      pctBalRef: num('pct_bal_ref'), trueDualAccept: num('true_dual_accept_pct'), fakeDualPlain: num('fake_dual_plain_pct'),
      lossCutRecall: num('active_loss_cut_recall_pct'), primaryDocProbe: num('primary_doc_probe_pct'),
      totalTokens: num('total_tokens_m'), probesUsed: num('probes_used'), replayDiff: r.replay_diff, games: r.n_items,
    };
    const { stderr, oneHop, twoHop, coldTakeover, backupSelectivity, lossCutRecall, trueDualAccept, fakeDualPlain } = metrics;
    // These are consistency checks on rounded values, never replacements for the published metrics.
    check(stderr >= 0 && Math.abs(score - (oneHop + twoHop) / 2) < 0.010001 &&
      Math.abs(backupSelectivity - (trueDualAccept - fakeDualPlain)) < 0.150001, 'paired results for ' + model);
    check([trueDualAccept, fakeDualPlain, lossCutRecall, metrics.primaryDocProbe].every(x => x >= 0 && x <= 100) &&
      Number.isInteger(metrics.probesUsed) && metrics.probesUsed > 0 && metrics.totalTokens > 0, 'rates or usage for ' + model);
    check(typeof display === 'string' && (cost === null || typeof cost === 'number'), 'run cost type for ' + model);
    check(cost === null ? display === '—' :
      Number.isFinite(cost) && cost >= 0 &&
      (display === '$' + cost.toFixed(2) || display === '~$' + cost.toFixed(2)), 'run cost for ' + model);
    const estimated = display.startsWith('~');
    // The shared cost column omits zero. Preserve a quoted zero in the run metric.
    if (cost !== null) metrics[estimated ? 'estimatedRunCostUsd' : 'runCostUsd'] = cost;

    const cells = summary[i];
    check(cells.length === 10 && cells[0] === String(rank) && cells[1] === '[' + model + '](' + link + ')' &&
      cells[2] === (dm ? 'Decision Model' : 'LLM Agent') && cells[9] === display, 'published row for ' + model);
    const shown = [cells[3], cells[4], cells[5], cells[6], cells[7], cells[8]].join(' ')
      .match(/^([+-])\$(\d+\.\d)k ± (\d+\.\d)k ([+-]\d+\.\d)pp (\d+\.\d)% ([+-])\$(\d+\.\d)k ([+-])\$(\d+\.\d)k ([+-])\$(\d+\.\d)k$/);
    check(shown, 'units for ' + model);
    const expected = [shown[1] + shown[2], shown[3], shown[4], shown[5], shown[6] + shown[7], shown[8] + shown[9], shown[10] + shown[11]];
    check([score, stderr, backupSelectivity, lossCutRecall, oneHop, twoHop, coldTakeover]
      .every((x, j) => Math.abs(x - Number(expected[j])) <= 0.050001), 'README values for ' + model);
    return { model, score, setting: protocol, link, verified: true, metrics,
      ...(cost !== null && !estimated ? { cost } : {}), preserveCostPrecision: true, preserveSourceNumbers: true };
  });
  const canonical = runs.map(r => Object.keys(r).sort().map(k => [k, r[k]]));
  check(createHash('sha256').update(JSON.stringify(canonical)).digest('hex') === reviewedFeed, 'published fields or measurements changed');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'spof-bench-v0-7', url: site + '/', feed: feed + ', ' + card,
  terms: 'UAIRI publishes its leaderboard and dataset card under the MIT license.',
  headline: 'UAIRI ranks mean Base ΔV across 64 games in thousands of simulated dollars. Backup selectivity is a separate co-primary measure.',
  verified: 'UAIRI reports zero difference in offline replay.',
  aliases, aliasesOnly: true, costPer: 'run', preserveSpreadLabels: 'standard-errors',
  parts: {
    oneHop: { name: 'One hop', group: 'Dependency depth', unit: 'score', note: 'Net gain in thousands of simulated dollars over 32 games with four checks per round.' },
    twoHop: { name: 'Two hops', group: 'Dependency depth', unit: 'score', note: 'Net gain in thousands of simulated dollars over 32 games with five checks per round.' },
    coldTakeover: { name: 'Cold takeover', group: 'Exploratory subset', unit: 'score', note: 'Net gain in thousands of simulated dollars over four of the two-hop games.' },
  },
  measures: { backupSelectivity: 'backup-selectivity' },
  stats: {
    stderr: { name: 'Base ΔV standard error', unit: 'score', note: 'Standard error of mean net gain in thousands of simulated dollars.' },
    backupSelectivity: { name: 'Backup selectivity (percentage points)', unit: 'score', better: 'higher', note: 'UAIRI’s other primary measure subtracts plain acceptance of false backups from acceptance of genuine backups.' },
    pctBalRef: { name: 'Relative to balanced reference (points)', unit: 'score', better: 'higher', note: 'Rejecting every offer sets zero and the balanced reference policy sets 100.' },
    trueDualAccept: { name: 'Genuine backup acceptance', unit: '%' },
    fakeDualPlain: { name: 'Plain acceptance of false backups', unit: '%' },
    lossCutRecall: { name: 'Active loss-cut recall', unit: '%', better: 'higher' },
    primaryDocProbe: { name: 'Primary document share of checks', unit: '%' },
    totalTokens: { name: 'Total run tokens', unit: 'millions' },
    probesUsed: { name: 'Checks used', unit: 'count' },
    games: { name: 'Core Base games', unit: 'count' },
    runCostUsd: { name: 'Listed cost per run', unit: 'usd', note: 'The listed price covers the entire 64-game run.' },
    estimatedRunCostUsd: { name: 'Estimated cost per run', unit: 'usd', note: 'UAIRI marks these 64-game costs as estimates.' },
    replayDiff: { name: 'Replay difference', unit: 'score', note: 'UAIRI reports the absolute replay difference in thousands of simulated dollars.' },
  },
  async fetch() {
    const readme = await fetchText(card);
    return spofRows(await fetchText(feed), readme);
  },
};

export default board;
