import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { dataPath, fetchText, readJson } from '../lib/util.ts';
import { makeResolver } from '../lib/models.ts';
import { scoreValues } from '../lib/score-precision.ts';
import { text } from '../lib/html.ts';

// The leaderboard compares FINAL programs. The curves show best-so-far programs, which sometimes differ.
// Use the exact final series.score from each corpus for a ten-way harmonic-mean check.
const corpora = [
  'enwik9',
  'zhwiki9',
  'wiki_en_zh',
  'cedict',
  'plotly_min_js',
  'linux_headers',
  'thunderbird_log',
  'tears_of_steel',
  'eroica',
  'qwen_weights',
];
type Series = { latest?: boolean; model: string; name: string; score: number; curve: number[][] };
type Row = Series & { visible: string; ratio: number; tokens: number; seconds: number; peak: number; cells: string[] };
type Table = { visible: string; cells: string[] };

function checkTokens(label: string, tokens: number) {
  const shown = /^([\d]+(?:\.\d+)?)([kMB])$/.exec(label);
  if (!shown) throw new Error('Missing token count');
  const scale = shown[2] === 'M' ? 1e6 : shown[2] === 'B' ? 1e9 : 1e3;
  if (Math.abs(tokens / scale - Number(shown[1])) > 0.50001 * 10 ** -(shown[1].split('.')[1]?.length ?? 0))
    throw new Error('Changed token unit');
}

// Since December 18 only the latest runs have an overall curve. All ten corpus charts still cover every run.
function parse(html: string, corpus: string, all?: Map<string, Table>) {
  const overall = corpus === 'all corpora';
  const scripts = [...html.matchAll(/<script id="chart-data" type="application\/json">([\s\S]*?)<\/script>/g)];
  if (scripts.length !== 1) throw new Error('Missing or duplicate compression chart');
  const raw = scripts[0][1];
  const source: { name: string; series: Series[] } = JSON.parse(raw);
  if (source.name !== corpus || !Array.isArray(source.series) || (all ? source.series.length !== 9 : source.series.length < 18))
    throw new Error('Unknown compression cohort');
  for (const key of ['model', 'score', 'curve']) {
    if (raw.split('"' + key + '":').length !== source.series.length + 1) throw new Error('Changed series structure');
  }
  const items = new Map<string, Row>();
  // Kimi and DeepSeek use dotted version numbers in otherwise plain model slugs.
  const tr = [...html.matchAll(/<tr\b[^>]*data-href="(?:\.\.\/)?models\/([\w-]+(?:\.[\w-]+)*)\.html"[^>]*>([\s\S]*?)<\/tr>/g)];
  const counts = [...html.matchAll(/<label for="view-all">All runs <span class="count">(\d+)<\/span><\/label>/g)];
  if (tr.length !== (html.match(/<tr\b[^>]*\bdata-href\s*=/gi) ?? []).length ||
    (!all && tr.length !== source.series.length) ||
    ((all || counts.length) && (counts.length !== 1 || Number(counts[0][1]) !== tr.length)) ||
    (all && (tr.length < 30 || tr.length <= source.series.length))) throw new Error('Mismatched chart and table');
  for (const [whole, id, row] of tr) {
    const href = (overall ? '' : '../') + 'models/' + id + '.html';
    if (!whole.slice(0, whole.indexOf('>')).includes('data-href="' + href + '"')) throw new Error('Compression row link mismatch');
    const links = [...row.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)];
    if (links.length !== 1 || links[0][1] !== href) throw new Error('Compression model link mismatch');
    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((c) => text(c[1]));
    const series = source.series.filter((r) => r.model === id);
    if (all) {
      if (cells.length !== 3 || all.has(id)) throw new Error('Changed overall compression row');
      all.set(id, { visible: cells[0], cells });
      const classes = /\bclass="([^"]+)"/.exec(whole.slice(0, whole.indexOf('>')))?.[1].split(/\s+/);
      if (!classes || classes.includes('extra') !== !series.length) throw new Error('Changed latest compression runs');
      if (!series.length) continue;
      if (series[0].latest !== true) throw new Error('Expected latest overall curve');
    }
    if (cells.length !== (overall ? 3 : 10) || series.length !== 1 || items.has(id))
      throw new Error('Changed model or table columns');
    const r = series[0];
    const last = r.curve.at(-1);
    if (
      !last ||
      last.length !== 3 ||
      last[0] !== 12 ||
      !Number.isFinite(last[1]) ||
      last[1] <= 0 ||
      !Number.isFinite(last[2]) ||
      last[2] < 0 ||
      !Number.isFinite(r.score) ||
      r.score < 0
    )
      throw new Error('Incomplete twelve-hour compression run');
    if (all ? cells[0].replace(/ \([a-z]+, (?:truncation|compaction)\)$/, '') !== r.name
      : overall ? ![cells[0], cells[0].replace(/ \([a-z]+\)$/, '')].includes(r.name) : cells[0] !== r.name)
      throw new Error('Compression label mismatch');
    const label = /^(\d+\.\d+)×$/.exec(cells[1]);
    if (r.score === 0) {
      if (overall ? !/^invalid on \d+$/.test(cells[1]) : cells[1] !== '0× invalid')
        throw new Error('Unmarked invalid run');
    } else if (!label || Math.abs(Number(label[1]) - r.score) > 0.50001 * 10 ** -label[1].split('.')[1].length) {
      throw new Error('Compression ratio disagrees with chart data');
    }
    const tokens = Math.round(last[1] * 1e6);
    checkTokens(cells[overall ? 2 : 8], tokens);
    const seconds = overall || r.score === 0 ? 0 : Number(/^(\d+) s$/.exec(cells[9])?.[1]);
    if (!Number.isFinite(seconds)) throw new Error('Missing decode time');
    items.set(id, { ...r, visible: cells[0], ratio: Number(label?.[1] ?? 0), tokens, seconds, peak: last[2], cells });
  }
  if (items.size !== source.series.length) throw new Error('Unmatched compression series');
  return items;
}
type Stored = [string, string, string, string, number, unknown, unknown, unknown, Record<string, number>, { link: string }];

// GPT-6.3 Astra's max truncation run entered the table without an overall
// curve. Its linked model page confirms all ten corpus series. Pin the link,
// identity, score and all 92 stored measurements on admission and replay.
// https://facebookresearch.github.io/compression_bench/models/gpt-6-3-astra-max.html
function tableOnly(link: string, model: string, setting: string, harness: string, score: number, metrics: Record<string, number>) {
  const values = [link, model, setting, harness, score, Object.entries(metrics).sort()];
  return createHash('sha256').update(JSON.stringify(values)).digest('hex') ===
    '643afef1472e61af60af934dfbdd108c905336cb7e43e1154c3e420fb33ffa80';
}

// When a run leaves the overall chart, keep its previously published precision and peak only if the
// same linked run still reports the identical headline and every stored corpus measurement.
function priorRows() {
  const shard = readJson<{ rows: Stored[]; others?: Stored[] }>(dataPath('scores', 'rows', 'c.json'));
  const rows = new Map<string, Stored>();
  for (const r of [...shard.rows, ...(shard.others ?? [])]) {
    if (r[0] !== board.benchmark) continue;
    if (!r[9]?.link || rows.has(r[9].link) || !r[8] || r[6] !== null || r[7] !== null ||
        ('harmonicMean' in r[8]) !== ('peak' in r[8]) ||
        (!r[9].link.endsWith('-compaction.html') && !('harmonicMean' in r[8]) &&
          !tableOnly(r[9].link, r[1], r[2], r[3], r[4], r[8])))
      throw new Error('Review stored compression identities');
    rows.set(r[9].link, r);
  }
  if (rows.size < 23) throw new Error('Missing stored compression runs');
  return rows;
}

const board: Leaderboard & { exactMetrics: readonly string[] } = {
  exactMetrics: ['harmonicMean', ...corpora, 'peak', 'totalTokens', ...corpora.map((k) => k + 'Tokens')],
  benchmark: 'compression-bench',
  url: 'https://facebookresearch.github.io/compression_bench/',
  feed: 'https://facebookresearch.github.io/compression_bench/',
  terms: 'Meta publishes the leaderboard and chart data on its public Compression Bench project pages.',
  headline:
    'The score is the harmonic mean of ten final compression ratios. Each model runs in mini-SWE-agent for up to twelve hours per file. The time chart tracks the best result so far. Settings without compaction use truncation.',
  parts: {
    enwik9: { name: 'enwik9', unit: 'score', better: 'higher' },
    zhwiki9: { name: 'zhwiki9', unit: 'score', better: 'higher' },
    wiki_en_zh: { name: 'wiki_en_zh', unit: 'score', better: 'higher' },
    cedict: { name: 'cedict', unit: 'score', better: 'higher' },
    plotly_min_js: { name: 'plotly_min_js', unit: 'score', better: 'higher' },
    linux_headers: { name: 'linux_headers', unit: 'score', better: 'higher' },
    thunderbird_log: { name: 'thunderbird_log', unit: 'score', better: 'higher' },
    tears_of_steel: { name: 'tears_of_steel', unit: 'score', better: 'higher' },
    eroica: { name: 'eroica', unit: 'score', better: 'higher' },
    qwen_weights: { name: 'qwen_weights', unit: 'score', better: 'higher' },
  },
  stats: {
    harmonicMean: { name: 'Final harmonic mean before rounding', unit: 'score', better: 'higher' },
    totalTokens: { name: 'Total tokens across ten files', unit: 'tokens', better: 'lower' },
    enwik9MB: { name: 'enwik9 compressed size (MB)', unit: 'score', better: 'lower' },
    zhwiki9MB: { name: 'zhwiki9 compressed size (MB)', unit: 'score', better: 'lower' },
    wiki_en_zhMB: { name: 'wiki_en_zh compressed size (MB)', unit: 'score', better: 'lower' },
    cedictMB: { name: 'cedict compressed size (MB)', unit: 'score', better: 'lower' },
    plotly_min_jsMB: { name: 'plotly_min_js compressed size (MB)', unit: 'score', better: 'lower' },
    linux_headersMB: { name: 'linux_headers compressed size (MB)', unit: 'score', better: 'lower' },
    thunderbird_logMB: { name: 'thunderbird_log compressed size (MB)', unit: 'score', better: 'lower' },
    tears_of_steelMB: { name: 'tears_of_steel compressed size (MB)', unit: 'score', better: 'lower' },
    eroicaMB: { name: 'eroica compressed size (MB)', unit: 'score', better: 'lower' },
    qwen_weightsMB: { name: 'qwen_weights compressed size (MB)', unit: 'score', better: 'lower' },
    peak: { name: 'Best ratio at twelve hours', unit: 'score', better: 'higher' },
    decode: { name: 'Total decode time', unit: 'seconds', better: 'lower' },
    enwik9Tokens: { name: 'enwik9 tokens', unit: 'tokens', better: 'lower' },
    enwik9Decode: { name: 'enwik9 decode time', unit: 'seconds', better: 'lower' },
    enwik9Bpb: { name: 'enwik9 bits per byte', unit: 'score', better: 'lower' },
    enwik9Hour1: { name: 'enwik9 best at 1 h', unit: 'score', better: 'higher' },
    enwik9Hour4: { name: 'enwik9 best at 4 h', unit: 'score', better: 'higher' },
    enwik9Hour8: { name: 'enwik9 best at 8 h', unit: 'score', better: 'higher' },
    enwik9Hour12: { name: 'enwik9 best at 12 h', unit: 'score', better: 'higher' },
    zhwiki9Tokens: { name: 'zhwiki9 tokens', unit: 'tokens', better: 'lower' },
    zhwiki9Decode: { name: 'zhwiki9 decode time', unit: 'seconds', better: 'lower' },
    zhwiki9Bpb: { name: 'zhwiki9 bits per byte', unit: 'score', better: 'lower' },
    zhwiki9Hour1: { name: 'zhwiki9 best at 1 h', unit: 'score', better: 'higher' },
    zhwiki9Hour4: { name: 'zhwiki9 best at 4 h', unit: 'score', better: 'higher' },
    zhwiki9Hour8: { name: 'zhwiki9 best at 8 h', unit: 'score', better: 'higher' },
    zhwiki9Hour12: { name: 'zhwiki9 best at 12 h', unit: 'score', better: 'higher' },
    wiki_en_zhTokens: { name: 'wiki_en_zh tokens', unit: 'tokens', better: 'lower' },
    wiki_en_zhDecode: { name: 'wiki_en_zh decode time', unit: 'seconds', better: 'lower' },
    wiki_en_zhBpb: { name: 'wiki_en_zh bits per byte', unit: 'score', better: 'lower' },
    wiki_en_zhHour1: { name: 'wiki_en_zh best at 1 h', unit: 'score', better: 'higher' },
    wiki_en_zhHour4: { name: 'wiki_en_zh best at 4 h', unit: 'score', better: 'higher' },
    wiki_en_zhHour8: { name: 'wiki_en_zh best at 8 h', unit: 'score', better: 'higher' },
    wiki_en_zhHour12: { name: 'wiki_en_zh best at 12 h', unit: 'score', better: 'higher' },
    cedictTokens: { name: 'cedict tokens', unit: 'tokens', better: 'lower' },
    cedictDecode: { name: 'cedict decode time', unit: 'seconds', better: 'lower' },
    cedictBpb: { name: 'cedict bits per byte', unit: 'score', better: 'lower' },
    cedictHour1: { name: 'cedict best at 1 h', unit: 'score', better: 'higher' },
    cedictHour4: { name: 'cedict best at 4 h', unit: 'score', better: 'higher' },
    cedictHour8: { name: 'cedict best at 8 h', unit: 'score', better: 'higher' },
    cedictHour12: { name: 'cedict best at 12 h', unit: 'score', better: 'higher' },
    plotly_min_jsTokens: { name: 'plotly_min_js tokens', unit: 'tokens', better: 'lower' },
    plotly_min_jsDecode: { name: 'plotly_min_js decode time', unit: 'seconds', better: 'lower' },
    plotly_min_jsBpb: { name: 'plotly_min_js bits per byte', unit: 'score', better: 'lower' },
    plotly_min_jsHour1: { name: 'plotly_min_js best at 1 h', unit: 'score', better: 'higher' },
    plotly_min_jsHour4: { name: 'plotly_min_js best at 4 h', unit: 'score', better: 'higher' },
    plotly_min_jsHour8: { name: 'plotly_min_js best at 8 h', unit: 'score', better: 'higher' },
    plotly_min_jsHour12: { name: 'plotly_min_js best at 12 h', unit: 'score', better: 'higher' },
    linux_headersTokens: { name: 'linux_headers tokens', unit: 'tokens', better: 'lower' },
    linux_headersDecode: { name: 'linux_headers decode time', unit: 'seconds', better: 'lower' },
    linux_headersBpb: { name: 'linux_headers bits per byte', unit: 'score', better: 'lower' },
    linux_headersHour1: { name: 'linux_headers best at 1 h', unit: 'score', better: 'higher' },
    linux_headersHour4: { name: 'linux_headers best at 4 h', unit: 'score', better: 'higher' },
    linux_headersHour8: { name: 'linux_headers best at 8 h', unit: 'score', better: 'higher' },
    linux_headersHour12: { name: 'linux_headers best at 12 h', unit: 'score', better: 'higher' },
    thunderbird_logTokens: { name: 'thunderbird_log tokens', unit: 'tokens', better: 'lower' },
    thunderbird_logDecode: { name: 'thunderbird_log decode time', unit: 'seconds', better: 'lower' },
    thunderbird_logBpb: { name: 'thunderbird_log bits per byte', unit: 'score', better: 'lower' },
    thunderbird_logHour1: { name: 'thunderbird_log best at 1 h', unit: 'score', better: 'higher' },
    thunderbird_logHour4: { name: 'thunderbird_log best at 4 h', unit: 'score', better: 'higher' },
    thunderbird_logHour8: { name: 'thunderbird_log best at 8 h', unit: 'score', better: 'higher' },
    thunderbird_logHour12: { name: 'thunderbird_log best at 12 h', unit: 'score', better: 'higher' },
    tears_of_steelTokens: { name: 'tears_of_steel tokens', unit: 'tokens', better: 'lower' },
    tears_of_steelDecode: { name: 'tears_of_steel decode time', unit: 'seconds', better: 'lower' },
    tears_of_steelBpb: { name: 'tears_of_steel bits per byte', unit: 'score', better: 'lower' },
    tears_of_steelHour1: { name: 'tears_of_steel best at 1 h', unit: 'score', better: 'higher' },
    tears_of_steelHour4: { name: 'tears_of_steel best at 4 h', unit: 'score', better: 'higher' },
    tears_of_steelHour8: { name: 'tears_of_steel best at 8 h', unit: 'score', better: 'higher' },
    tears_of_steelHour12: { name: 'tears_of_steel best at 12 h', unit: 'score', better: 'higher' },
    eroicaTokens: { name: 'eroica tokens', unit: 'tokens', better: 'lower' },
    eroicaDecode: { name: 'eroica decode time', unit: 'seconds', better: 'lower' },
    eroicaBpb: { name: 'eroica bits per byte', unit: 'score', better: 'lower' },
    eroicaHour1: { name: 'eroica best at 1 h', unit: 'score', better: 'higher' },
    eroicaHour4: { name: 'eroica best at 4 h', unit: 'score', better: 'higher' },
    eroicaHour8: { name: 'eroica best at 8 h', unit: 'score', better: 'higher' },
    eroicaHour12: { name: 'eroica best at 12 h', unit: 'score', better: 'higher' },
    qwen_weightsTokens: { name: 'qwen_weights tokens', unit: 'tokens', better: 'lower' },
    qwen_weightsDecode: { name: 'qwen_weights decode time', unit: 'seconds', better: 'lower' },
    qwen_weightsBpb: { name: 'qwen_weights bits per byte', unit: 'score', better: 'lower' },
    qwen_weightsHour1: { name: 'qwen_weights best at 1 h', unit: 'score', better: 'higher' },
    qwen_weightsHour4: { name: 'qwen_weights best at 4 h', unit: 'score', better: 'higher' },
    qwen_weightsHour8: { name: 'qwen_weights best at 8 h', unit: 'score', better: 'higher' },
    qwen_weightsHour12: { name: 'qwen_weights best at 12 h', unit: 'score', better: 'higher' },
  },
  reference: ['mini-SWE-agent'],
  chart: {
    title: 'Compression ratio and tokens',
    x: { key: 'totalTokens', label: 'Total tokens', unit: 'tokens', better: 'lower' },
    y: { key: 'score', label: 'Final compression ratio', better: 'higher' },
    note: 'Each point shows the final ratio and tokens across ten files.',
  },
  async fetch() {
    const page = await fetchText(board.feed, { redirect: 'error' });
    if (!page.includes('mini-SWE-agent with 12h acting limit') || !page.includes('harmonic mean over all 10 corpora'))
      throw new Error('Review changed compression protocol');
    const paths = [...page.matchAll(/href="corpora\/([\w-]+)\.html"/g)].map((v) => v[1]);
    if (paths.length !== corpora.length || corpora.some((k) => !paths.includes(k))) throw new Error('Corpora changed');
    const split = page.includes('thinking level, context strategy.');
    if (split && (!page.includes('<b>Truncation</b>') || !page.includes('<b>Compaction</b>')))
      throw new Error('Review compression context strategies');
    const all = split ? new Map<string, Table>() : undefined;
    const overall = parse(page, 'all corpora', all);
    const runs = all ?? overall;
    const prior = split || page.includes('for="view-all"') ? priorRows() : new Map<string, Stored>();
    const resolve = makeResolver();
    const columns = new Map<string, Map<string, Row>>();
    for (const key of corpora) {
      const values = parse(await fetchText(board.feed + 'corpora/' + key + '.html', { redirect: 'error' }), key);
      if (values.size !== runs.size) throw new Error('Incomplete corpus results');
      columns.set(key, values);
    }
    // The new corpus charts spell out effort and context. Require one naming
    // convention across every run and all ten corpora, including invalid runs.
    const fullLabels = split && [...columns.values()].every(column =>
      [...runs].every(([id, entry]) => column.get(id)?.name === entry.visible));
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const [id, entry] of runs) {
      const chart = overall.get(id);
      const tag = /^(.+) \((max|xhigh|medium|default|high|low)(?:, (truncation|compaction))?\)$/.exec(entry.visible);
      if (!tag || seen.has(entry.visible)) throw new Error('Missing or duplicate compression setting');
      seen.add(entry.visible);
      const compact = tag[3] === 'compaction';
      if (!!tag[3] !== split || compact !== id.endsWith('-compaction')) throw new Error('Compression context mismatch');
      const suffix = [!['default', 'medium'].includes(tag[2]) && tag[2], compact && 'compaction'].filter(Boolean);
      const corpusName = split ? tag[1] + (suffix.length ? ' (' + suffix.join(', ') + ')' : '') : chart!.name;
      const setting = tag[2] + ' effort' + (compact ? ' · compaction' : '');
      const link = board.feed + 'models/' + id + '.html';
      const old = prior.get(link);
      const metrics: Record<string, number> = {};
      let reciprocal = 0,
        bestReciprocal = 0,
        tokens = 0,
        seconds = 0,
        invalid = 0;
      for (const key of corpora) {
        const part = columns.get(key)!.get(id);
        if (!part || part.name !== (fullLabels ? entry.visible : corpusName)) throw new Error('Mismatched corpus system');
        metrics[key] = part.score;
        if (part.score > 0) {
          const packed = /^(\d+(?:\.\d+)?) (kB|MB)$/.exec(part.cells[2]);
          if (!packed || !(Number(packed[1]) > 0)) throw new Error('Missing compressed file size');
          metrics[key + 'MB'] = Number(packed[1]) / (packed[2] === 'kB' ? 1000 : 1);
          metrics[key + 'Tokens'] = part.tokens;
          metrics[key + 'Decode'] = part.seconds;
          const labels = ['Bpb', 'Hour1', 'Hour4', 'Hour8', 'Hour12'];
          for (let j = 0; j < labels.length; j++) {
            const point = part.cells[3 + j];
            if (point === '–' && j > 0 && j < 4) continue;
            if (!/^\d+(?:\.\d+)?$/.test(point)) throw new Error('Bad compression time series');
            metrics[key + labels[j]] = Number(point);
          }
        }
        if (part.score === 0) invalid++;
        else reciprocal += 1 / part.score;
        if (part.score > 0 && part.peak <= 0) throw new Error('Missing twelve-hour ratio');
        if (part.peak > 0) bestReciprocal += 1 / part.peak;
        tokens += part.tokens;
        seconds += part.seconds;
      }
      if (chart && Math.abs(tokens - chart.tokens) > 501) throw new Error('Token totals disagree');
      if (!chart) checkTokens(entry.cells[2], tokens);
      if (invalid) {
        if ((chart && chart.score !== 0) || entry.cells[1] !== 'invalid on ' + invalid)
          throw new Error('Invalid program in ranked result');
        continue;
      }
      const label = /^(\d+\.\d{3})×$/.exec(entry.cells[1]);
      if (split && !label) throw new Error('Unexpected compression ratio precision');
      const score = chart?.ratio ?? Number(label?.[1]);
      if (!Number.isFinite(score) || score <= 0 || Math.abs(corpora.length / reciprocal - score) > 0.00050001)
        throw new Error('Compression table mean changed');
      const mean = chart?.score ?? old?.[8].harmonicMean;
      const peak = chart?.peak ?? old?.[8].peak;
      if (mean !== undefined) metrics.harmonicMean = mean;
      metrics.decode = seconds;
      if (peak !== undefined) metrics.peak = peak;
      metrics.totalTokens = tokens;
      if (metrics.harmonicMean !== undefined && Math.abs(corpora.length / reciprocal - metrics.harmonicMean) > 1e-9)
        throw new Error('Compression mean changed');
      if (split && metrics.peak !== undefined && Math.abs(corpora.length / bestReciprocal - metrics.peak) > 0.00005001)
        throw new Error('Compression peak changed');
      // The visible label omits the checkpoint. The chart ID and every model link include it.
      let model = tag[1];
      const checkpoint = id.replace(/-compaction$/, '');
      if (model === 'DeepSeek V4.1 Flash' || checkpoint === 'DeepSeek-V4.1-Flash-1214') {
        if (model !== 'DeepSeek V4.1 Flash' || checkpoint !== 'DeepSeek-V4.1-Flash-1214') throw new Error('Review DeepSeek checkpoint');
        model = 'DeepSeek V4.1 Flash-1214';
      }
      const row = { model, setting, harness: 'mini-SWE-agent', score, link, metrics };
      const current = scoreValues(row, false, board.exactMetrics).metrics;
      if (!compact && !chart && !old && !tableOnly(link, resolve(model)?.id ?? model, setting, row.harness, score, current))
        throw new Error('Review uncharted compression run');
      if (old) {
        if (old[1] !== (resolve(model)?.id ?? model) || old[2] !== setting || old[3] !== row.harness || old[4] !== score ||
            Object.entries(old[8]).some(([k, v]) => current[k] !== v))
          throw new Error('Review changed compression measurements');
        prior.delete(link);
      }
      rows.push(row);
    }
    if (prior.size || (split && rows.length < 29)) throw new Error('Missing previous compression runs');
    if (rows.length < 17) throw new Error('Missing ranked results');
    return rows;
  },
};
export default board;
